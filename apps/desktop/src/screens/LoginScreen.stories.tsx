import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { LoginScreen } from "./LoginScreen";

const meta = {
  title: "Screens/Login",
  component: LoginScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LoginScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const GoogleEnabled: Story = { args: { googleEnabled: true } };

/** Server has Google sign-in disabled: token form only. */
export const TokenOnly: Story = { args: { googleEnabled: false } };

export const InvalidToken: Story = { args: { googleEnabled: true, initialError: true } };
