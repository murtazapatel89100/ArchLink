import { createRouter, memoryHistory } from "@solidjs/router";
import type { Preview } from "storybook-solidjs-vite";
import "../src/styles/index.css";

// Screens call useNavigate/useParams, so stories render inside a router. The story itself is the root
// layout; navigation inside Storybook just updates this in-memory history.
const StoryRouter = createRouter({
  history: memoryHistory("/"),
  routes: [{ path: "*all", component: () => null }],
});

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
    // Every story renders inside a router (screens use useNavigate) and the dark theme root.
    (Story) => {
      document.documentElement.dataset.theme = "dark";
      return (
        <StoryRouter>
          {() => (
            <div class="min-h-screen bg-app-bg p-6 text-text-primary">
              <Story />
            </div>
          )}
        </StoryRouter>
      );
    },
  ],
} satisfies Preview;
