/* @refresh reload */
import { HashRouter } from "@solidjs/router";
import { render } from "solid-js/web";
import App from "./App";
import { AppRoutes } from "./routes";
import "./styles/index.css";

render(
  () => (
    <HashRouter root={App}>
      <AppRoutes />
    </HashRouter>
  ),
  document.getElementById("root") as HTMLElement,
);
