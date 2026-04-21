mod db;

use std::sync::Mutex;
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    Emitter, Manager, WebviewUrl, WebviewWindowBuilder,
};

// ─── Shared state ────────────────────────────────────────────────────────────

struct AppState {
    previous_app: Mutex<Option<String>>,
    own_write: Mutex<Option<String>>,
    qp_just_shown: Mutex<bool>,
}

// ─── macOS helpers ───────────────────────────────────────────────────────────

fn get_frontmost_app() -> Option<String> {
    #[cfg(target_os = "macos")]
    {
        let out = std::process::Command::new("osascript")
            .args(["-e", "tell application \"System Events\" to get name of first application process whose frontmost is true"])
            .output()
            .ok()?;
        let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
        return if s.is_empty() { None } else { Some(s) };
    }
    #[allow(unreachable_code)]
    None
}

fn is_ollama_installed() -> bool {
    ["/usr/local/bin/ollama", "/usr/bin/ollama", "/opt/homebrew/bin/ollama"]
        .iter()
        .any(|p| std::path::Path::new(p).exists())
}

fn ping_ollama() -> bool {
    std::net::TcpStream::connect_timeout(
        &"127.0.0.1:11434".parse().unwrap(),
        std::time::Duration::from_secs(2),
    )
    .is_ok()
}

// ─── Clipboard monitor ───────────────────────────────────────────────────────

fn start_clipboard_monitor(app: tauri::AppHandle) {
    std::thread::spawn(move || {
        let mut cb = match arboard::Clipboard::new() {
            Ok(c) => c,
            Err(_) => return,
        };
        let mut last = cb.get_text().unwrap_or_default();
        loop {
            std::thread::sleep(std::time::Duration::from_millis(500));
            if let Ok(current) = cb.get_text() {
                if !current.is_empty() && current != last {
                    let is_own = {
                        let state = app.state::<AppState>();
                        let own = state.own_write.lock().unwrap();
                        own.as_deref() == Some(current.as_str())
                    };
                    last = current.clone();
                    if is_own {
                        continue;
                    }
                    let source_app = get_frontmost_app();
                    app.emit("new-clip", serde_json::json!({ "text": current, "source_app": source_app })).ok();
                }
            }
        }
    });
}

// ─── Tauri commands ──────────────────────────────────────────────────────────

#[tauri::command]
fn get_all_clips() -> Result<Vec<db::Clip>, String> {
    db::get_all_clips()
}

#[tauri::command]
fn insert_clip(data: db::InsertClipInput) -> Result<db::InsertClipResult, String> {
    db::insert_clip(data)
}

#[tauri::command]
fn search_clips(query: String) -> Result<Vec<db::Clip>, String> {
    db::search_clips(query)
}

#[tauri::command]
fn get_clips_by_category(category: String) -> Result<Vec<db::Clip>, String> {
    db::get_clips_by_category(category)
}

#[tauri::command]
fn toggle_pin(id: i64) -> Result<(), String> {
    db::toggle_pin(id)
}

#[tauri::command]
fn delete_clip(id: i64) -> Result<(), String> {
    db::delete_clip(id)
}

#[tauri::command]
fn clear_all() -> Result<(), String> {
    db::clear_all()
}

#[tauri::command]
fn update_clip_ai(id: i64, summary: Option<String>, ai_tags: Option<String>) -> Result<(), String> {
    db::update_clip_ai(id, summary, ai_tags)
}

#[tauri::command]
fn get_stats() -> Result<db::StatsResult, String> {
    db::get_stats()
}

#[tauri::command]
fn get_all_collections() -> Result<Vec<db::Collection>, String> {
    db::get_all_collections()
}

#[tauri::command]
fn insert_collection(data: db::InsertCollectionInput) -> Result<i64, String> {
    db::insert_collection(data)
}

#[tauri::command]
fn delete_collection(id: i64) -> Result<(), String> {
    db::delete_collection(id)
}

#[tauri::command]
fn add_clip_to_collection(clip_id: i64, collection_id: i64) -> Result<(), String> {
    db::add_clip_to_collection(clip_id, collection_id)
}

#[tauri::command]
fn remove_clip_from_collection(clip_id: i64, collection_id: i64) -> Result<(), String> {
    db::remove_clip_from_collection(clip_id, collection_id)
}

#[tauri::command]
fn get_clips_in_collection(collection_id: i64) -> Result<Vec<db::Clip>, String> {
    db::get_clips_in_collection(collection_id)
}

#[tauri::command]
fn hide_quickpaste(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("quickpaste") {
        w.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn write_clipboard(text: String, state: tauri::State<AppState>) -> Result<(), String> {
    *state.own_write.lock().unwrap() = Some(text.clone());
    let mut cb = arboard::Clipboard::new().map_err(|e| e.to_string())?;
    cb.set_text(text).map_err(|e| e.to_string())
}

#[tauri::command]
async fn paste_clip(
    text: String,
    window: tauri::WebviewWindow,
    state: tauri::State<'_, AppState>,
) -> Result<(), String> {
    *state.own_write.lock().unwrap() = Some(text.clone());
    let mut cb = arboard::Clipboard::new().map_err(|e| e.to_string())?;
    cb.set_text(text).map_err(|e| e.to_string())?;
    window.hide().ok();

    #[cfg(target_os = "macos")]
    {
        let prev = state.previous_app.lock().unwrap().clone();
        tokio::time::sleep(tokio::time::Duration::from_millis(100)).await;
        let script = match prev {
            Some(app_name) => format!(
                "tell application \"{}\" to activate\ndelay 0.05\ntell application \"System Events\" to keystroke \"v\" using command down",
                app_name
            ),
            None => "tell application \"System Events\" to keystroke \"v\" using command down".into(),
        };
        tokio::process::Command::new("osascript")
            .arg("-e")
            .arg(&script)
            .spawn()
            .ok();
    }
    Ok(())
}

#[tauri::command]
async fn setup_ollama(app: tauri::AppHandle) -> Result<(), String> {
    app.emit("ollama-setup-progress", serde_json::json!({ "step": "installing", "message": "Requesting permission to install Ollama..." })).ok();

    #[cfg(target_os = "macos")]
    let install_cmd = "osascript -e 'do shell script \"curl -fsSL https://ollama.com/install.sh | sh\" with administrator privileges'";
    #[cfg(not(target_os = "macos"))]
    let install_cmd = "curl -fsSL https://ollama.com/install.sh | sh";

    let out = tokio::process::Command::new("sh")
        .arg("-c")
        .arg(install_cmd)
        .output()
        .await
        .map_err(|e| e.to_string())?;

    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).to_string());
    }

    app.emit("ollama-setup-progress", serde_json::json!({ "step": "pulling", "message": "Downloading llama3 model (this may take a while)..." })).ok();

    let pull = tokio::process::Command::new("ollama")
        .args(["pull", "llama3"])
        .output()
        .await
        .map_err(|e| e.to_string())?;

    if !pull.status.success() {
        return Err(String::from_utf8_lossy(&pull.stderr).to_string());
    }

    app.emit("ollama-setup-progress", serde_json::json!({ "step": "done", "message": "Setup complete!" })).ok();
    Ok(())
}

// ─── App entry ───────────────────────────────────────────────────────────────

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(AppState {
            previous_app: Mutex::new(None),
            own_write: Mutex::new(None),
            qp_just_shown: Mutex::new(false),
        })
        .setup(|app| {
            // Init DB
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            db::init(data_dir.join("clipmind.db"))
                .map_err(|e| tauri::Error::Io(std::io::Error::new(std::io::ErrorKind::Other, e)))?;

            // macOS: run as background app
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            // ── Main window ──────────────────────────────────────────────────
            let main_win = WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::default(),
            )
            .title("ClipMind")
            .inner_size(900.0, 700.0)
            .min_inner_size(700.0, 500.0)
            .decorations(true)
            .visible(false)
            .build()?;

            #[cfg(target_os = "macos")]
            {
                use tauri::TitleBarStyle;
                main_win.set_title_bar_style(TitleBarStyle::Overlay)?;
            }

            // Show dock + become regular app when main window shows
            let app_handle = app.handle().clone();
            main_win.on_window_event(move |event| {
                match event {
                    tauri::WindowEvent::Focused(true) => {
                        #[cfg(target_os = "macos")]
                        app_handle.set_activation_policy(tauri::ActivationPolicy::Regular).ok();
                    }
                    tauri::WindowEvent::CloseRequested { api, .. } => {
                        api.prevent_close();
                        app_handle.get_webview_window("main").map(|w| w.hide().ok());
                        #[cfg(target_os = "macos")]
                        app_handle.set_activation_policy(tauri::ActivationPolicy::Accessory).ok();
                    }
                    _ => {}
                }
            });

            // ── QuickPaste window ────────────────────────────────────────────
            let qp_win = WebviewWindowBuilder::new(
                app,
                "quickpaste",
                WebviewUrl::App("index.html#quick-paste".into()),
            )
            .title("ClipMind Quick Paste")
            .inner_size(520.0, 480.0)
            .decorations(false)
            .resizable(false)
            .always_on_top(true)
            .skip_taskbar(true)
            .visible(false)
            .build()?;

            qp_win.set_visible_on_all_workspaces(true)?;

            let qp_ref = qp_win.clone();
            let app_for_qp = app.handle().clone();
            qp_win.on_window_event(move |event| {
                if let tauri::WindowEvent::Focused(false) = event {
                    let just_shown = {
                        let state = app_for_qp.state::<AppState>();
                        let val = *state.qp_just_shown.lock().unwrap();
                        val
                    };
                    if !just_shown {
                        qp_ref.hide().ok();
                        #[cfg(target_os = "macos")]
                        app_for_qp.set_activation_policy(tauri::ActivationPolicy::Accessory).ok();
                    }
                }
            });

            // ── System tray ──────────────────────────────────────────────────
            let show_item = MenuItemBuilder::with_id("show", "Show Dashboard").build(app)?;
            let qp_item = MenuItemBuilder::with_id("quickpaste", "Quick Paste").build(app)?;
            let sep = tauri::menu::PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "Quit ClipMind").build(app)?;
            let menu = MenuBuilder::new(app)
                .items(&[&show_item, &qp_item, &sep, &quit_item])
                .build()?;

            let app_handle = app.handle().clone();
            TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("ClipMind")
                .title("📋")
                .on_menu_event(move |_tray, event| {
                    let app = &app_handle;
                    match event.id().as_ref() {
                        "show" => {
                            if let Some(w) = app.get_webview_window("main") {
                                #[cfg(target_os = "macos")]
                                app.set_activation_policy(tauri::ActivationPolicy::Regular).ok();
                                w.show().ok();
                                w.set_focus().ok();
                            }
                        }
                        "quickpaste" => {
                            if let Some(w) = app.get_webview_window("quickpaste") {
                                w.show().ok();
                                w.center().ok();
                                w.set_focus().ok();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .build(app)?;

            // ── Global shortcut Cmd+Shift+V ──────────────────────────────────
            use tauri_plugin_global_shortcut::GlobalShortcutExt;
            let app_handle = app.handle().clone();
            app.global_shortcut().on_shortcut(
                "CmdOrCtrl+Shift+V",
                move |app, _shortcut, event| {
                    if event.state() != tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        return;
                    }
                    let qp = match app.get_webview_window("quickpaste") {
                        Some(w) => w,
                        None => return,
                    };
                    if qp.is_visible().unwrap_or(false) {
                        qp.hide().ok();
                        return;
                    }
                    let state = app_handle.state::<AppState>();
                    // Record frontmost app before showing our window
                    #[cfg(target_os = "macos")]
                    {
                        let prev = get_frontmost_app();
                        *state.previous_app.lock().unwrap() = prev;
                    }
                    *state.qp_just_shown.lock().unwrap() = true;
                    #[cfg(target_os = "macos")]
                    app_handle.set_activation_policy(tauri::ActivationPolicy::Regular).ok();
                    qp.show().ok();
                    qp.center().ok();
                    qp.set_focus().ok();
                    qp.emit("quick-paste-reset", ()).ok();
                    // Clear grace period after window has settled
                    let app2 = app_handle.clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(std::time::Duration::from_millis(500));
                        let state = app2.state::<AppState>();
                        *state.qp_just_shown.lock().unwrap() = false;
                    });
                },
            )?;

            // ── Clipboard monitor ────────────────────────────────────────────
            start_clipboard_monitor(app.handle().clone());

            // ── First-launch Ollama check ────────────────────────────────────
            let app_handle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_millis(800));
                if !is_ollama_installed() {
                    if let Some(w) = app_handle.get_webview_window("main") {
                        w.show().ok();
                        w.set_focus().ok();
                        #[cfg(target_os = "macos")]
                        app_handle.set_activation_policy(tauri::ActivationPolicy::Regular).ok();
                        w.emit("should-setup-ollama", ()).ok();
                    }
                } else if !ping_ollama() {
                    std::process::Command::new("ollama").arg("serve").spawn().ok();
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_all_clips,
            get_clips_by_category,
            insert_clip,
            search_clips,
            toggle_pin,
            delete_clip,
            clear_all,
            update_clip_ai,
            get_stats,
            get_all_collections,
            insert_collection,
            delete_collection,
            add_clip_to_collection,
            remove_clip_from_collection,
            get_clips_in_collection,
            hide_quickpaste,
            write_clipboard,
            paste_clip,
            setup_ollama,
        ])
        .run(tauri::generate_context!())
        .expect("error running ClipMind");
}
