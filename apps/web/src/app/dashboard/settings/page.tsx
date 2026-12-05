"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import {
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button, ConfirmDialog } from "@/components/ui";
import { MOCK_USER } from "@/lib/mock-data";
import { actions } from "@/lib/store";
import { pushToast } from "@/lib/toast";

function Section({
  title,
  description,
  danger,
  children,
}: {
  title: string;
  description?: string;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={
        danger
          ? "rounded-[12px] border border-error/30 bg-app-surface p-5"
          : "rounded-[12px] border border-app-border bg-app-surface p-5"
      }
    >
      <div className="mb-4">
        <h2
          className={
            danger
              ? "text-[15px] font-semibold text-error"
              : "text-[15px] font-semibold text-text-primary"
          }
        >
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-[13px] text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-20 flex items-center border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-4 sm:px-6 min-h-[56px] py-2">
        <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
          Settings
        </h1>
      </div>

      <div className="w-full max-w-[760px] mx-auto p-4 sm:p-6 space-y-5">
        <Section
          title="Profile"
          description="Your account details come from Google."
        >
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary font-mono text-[16px] font-semibold text-accent">
              {MOCK_USER.initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-medium text-text-primary">
                {MOCK_USER.name}
              </div>
              <div className="font-mono text-[12px] text-text-secondary truncate">
                {MOCK_USER.email}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/12 px-2.5 py-1 text-[12px] font-medium text-success">
              <ShieldCheck size={13} strokeWidth={1.75} />
              Signed in with Google
            </span>
          </div>
          <p className="mt-4 text-[12px] text-text-secondary">
            To change your name or photo, update your Google account. Changes
            appear the next time you sign in.
          </p>
        </Section>

        <Section
          title="Appearance"
          description="Choose how ArchLink looks on this device."
        >
          <ThemeToggle />
        </Section>

        <Section
          title="Demo data"
          description="Everything in this preview is stored only in your browser."
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-text-secondary">
              Restore the sample links and tokens, discarding anything you
              created.
            </p>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw size={14} strokeWidth={1.5} />}
              onClick={() => setResetOpen(true)}
            >
              Reset demo data
            </Button>
          </div>
        </Section>

        <Section title="Danger zone" danger>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={16}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0 text-error"
              />
              <p className="text-[13px] text-text-secondary">
                Delete your account, all of your links and their click history.
                This can't be undone.
              </p>
            </div>
            <Button
              variant="danger"
              leftIcon={<Trash2 size={14} strokeWidth={1.5} />}
              onClick={() => setDeleteOpen(true)}
            >
              Delete account
            </Button>
          </div>
        </Section>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          actions.resetDemoData();
          pushToast("Demo data restored", "success");
        }}
        title="Reset demo data?"
        description="Links and API tokens you created in this browser will be replaced with the sample data."
        confirmLabel="Reset"
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => pushToast("Account deletion is mocked", "info")}
        title="Delete your account?"
        description="Your account, links and analytics would be permanently deleted. (This preview doesn't delete anything.)"
        confirmLabel="Delete account"
      />
    </div>
  );
}
