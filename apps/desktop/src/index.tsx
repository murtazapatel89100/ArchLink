/* @refresh reload */
import { render } from "@solidjs/web";
import App from "./App";
import { Router } from "./routes";
import "./styles/index.css";

render(
  () => <Router>{(props) => <App>{props.children}</App>}</Router>,
  document.getElementById("root") as HTMLElement,
);
