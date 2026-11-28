# ARCANA architecture

ARCANA is an offline Electron app that hosts a Vue 3 UI (built with Vite). The legacy engine
(`src/legacy/arcana-engine.js`) still owns state and persistence while Vue renders screens, dialogs and
"islands" through the integration layer. See `MIGRATION_STATUS.md` for progress.

```mermaid
flowchart TB
  subgraph Electron["Electron shell (desktop/)"]
    Main["main.cjs: window, arcana:// protocol, close-safety"]
    Preload["preload.cjs: IPC bridge"]
    Main --- Preload
  end

  subgraph Renderer["Renderer: Vite + Vue 3"]
    Entry["src/main.js"]
    App["App.vue: header, #app shell, footer, dialog, toast"]
    Entry --> App

    subgraph Integration["Integration layer"]
      Outlet["screens/screenOutlet.js: full screens"]
      Bridge["composables/uiBridge.js: data-vue-island mounts + dispatch"]
    end

    subgraph Vue["Vue UI"]
      Screens["screens/: Home, Library, Sessions, Launch, Report, Writing wizard, Session Zero"]
      Islands["components/: Live screen, Connections, Spellbook, Tracker, Audio ..."]
      Dialogs["components/dialogs/: FormDialog, ChoiceDialog, Conditions, RunHistory ..."]
    end

    Engine["legacy/arcana-engine.js: state, rules, journal/undo, tabletop canvas"]
    Domain["domain/: conditions.js, textSearch.js"]
    Data["data/documentTemplates.json"]

    Entry -- "bootArcana(bridge, outlet)" --> Engine
    Engine -- "show(screen, props)" --> Outlet --> Screens
    Engine -- "renders data-vue-island + model" --> Bridge --> Islands
    Engine -- "showDialog / formDialog" --> Dialogs
    Screens -- "dispatch(action, payload)" --> Engine
    Islands -- "dispatch(action, payload)" --> Engine
    Dialogs -- "apply()" --> Engine
    Engine --> Domain
    Engine --> Data
  end

  subgraph Storage["Local storage"]
    LS[("localStorage: campaign state, prefs")]
    Meta[("IndexedDB arcana.dm.metadata")]
    Assets[("IndexedDB arcana.dm.assets: attachments")]
  end

  Main -- "loads arcana://app/index.html" --> Entry
  Preload <-- "IPC" --> Engine
  Engine <--> LS
  Engine <--> Meta
  Engine <--> Assets
```

## Vue DevTools

`npm run dev` serves the app at http://127.0.0.1:4173 with `vite-plugin-vue-devtools` enabled (dev server only;
it is not part of `build`, so the Electron bundle is unchanged). Open the page and use the floating DevTools
button, or press Alt+Shift+D. Note that the live-screen islands are mounted as separate Vue apps by `uiBridge.js`,
so each island is inspected as its own app root.
