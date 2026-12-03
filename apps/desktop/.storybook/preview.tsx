import { HashRouter, Route } from "@solidjs/router";
import type { Preview } from "storybook-solidjs-vite";
import "../src/styles/index.css";

export default {
  parameters: {
    layout: "fullscreen",
    backgrounds: {
      options: {
        app: { name: "App", value: "#0B0F14" },
        surface: { name: "Surface", value: "#111827" },
      },
    },
    controls: { expanded: true },
    a11y: { test: "todo" },
  },
  initialGlobals: { backgrounds: { value: "app" } },
  decorators: [
    // Every story renders inside a router (screens use <A>/useNavigate) and the dark theme root.
    (Story) => {
      document.documentElement.dataset.theme = "dark";
      return (
        <HashRouter>
          <Route
            path="*"
            component={() => (
              <div class="min-h-screen bg-app-bg p-6 text-text-primary">
                <Story />
              </div>
            )}
          />
        </HashRouter>
      );
    },
  ],
} satisfies Preview;
