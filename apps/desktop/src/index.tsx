/* @refresh reload */
import { render } from "@solidjs/web";
import App from "./App";
import { actions } from "./lib/store";
import { pushToast } from "./lib/toast";
import { Router } from "./routes";
import "./styles/index.css";

const mount = () =>
  render(
    () => <Router>{(props) => <App>{props.children}</App>}</Router>,
    document.getElementById("root") as HTMLElement,
  );

// Restore the saved profile and session (keychain) before the first route decides between the
// login screen and the app. A no-op outside Tauri.
actions
  .bootstrap()
  .catch((err) =>
    pushToast(`Couldn't load server profiles: ${String(err?.detail ?? err)}`, "error"),
  )
  .finally(mount);
