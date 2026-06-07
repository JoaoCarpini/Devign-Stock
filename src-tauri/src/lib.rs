#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let sql_plugin = tauri_plugin_sql::Builder::new()
    .add_migrations(
      "sqlite:./estoque.db",
      vec![
        tauri_plugin_sql::Migration {
          version: 1,
          description: "create estoque tables",
          sql: include_str!("../sql/init.sql"),
          kind: tauri_plugin_sql::MigrationKind::Up,
        },
        tauri_plugin_sql::Migration {
          version: 2,
          description: "create invoices table",
          sql: include_str!("../sql/invoices.sql"),
          kind: tauri_plugin_sql::MigrationKind::Up,
        },
      ],
    )
    .build();

  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .plugin(sql_plugin)
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
