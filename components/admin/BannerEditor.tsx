
"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ImagePlus,
  Link2,
  Save,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import ImageUpload from "@/components/admin/ImageUpload";
import MediaPicker from "@/components/admin/MediaPicker";
import type { MediaAsset } from "@/lib/media";

export type BannerRecord = {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
  link: string | null;
  isActive: boolean;
  sortOrder: number;
};

type BannerDraft = Omit<BannerRecord, "id">;

type BannerEditorProps = {
  initialBanner?: BannerRecord;
};

const defaultDraft: BannerDraft = {
  title: "",
  subtitle: "",
  image: null,
  link: "/shop",
  isActive: true,
  sortOrder: 0,
};

export default function BannerEditor({
  initialBanner,
}: BannerEditorProps) {
  const router = useRouter();
  const isEditing = Boolean(initialBanner);

  const [draft, setDraft] = useState<BannerDraft>(
    initialBanner
      ? {
          title: initialBanner.title,
          subtitle: initialBanner.subtitle,
          image: initialBanner.image,
          link: initialBanner.link,
          isActive: initialBanner.isActive,
          sortOrder: initialBanner.sortOrder,
        }
      : defaultDraft
  );

  const [saving, setSaving] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [error, setError] = useState("");

  function updateField<K extends keyof BannerDraft>(
    field: K,
    value: BannerDraft[K]
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!draft.title.trim()) {
      setError("Please enter a banner title.");
      return;
    }

    if (!draft.image) {
      setError("Please upload or select a banner image.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/admin/banners", {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isEditing
            ? { ...draft, id: initialBanner!.id }
            : draft
        ),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error || "Unable to save the banner."
        );
      }

      router.push("/admin/banners");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleHide() {
    if (!initialBanner) return;

    const confirmed = window.confirm(
      "Hide this banner? It will no longer be displayed on the website."
    );

    if (!confirmed) return;

    setError("");
    setHiding(true);

    try {
      const response = await fetch(
        `/api/admin/banners?id=${encodeURIComponent(initialBanner.id)}`,
        { method: "DELETE" }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error || "Unable to hide the banner."
        );
      }

      router.push("/admin/banners");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while hiding the banner."
      );
    } finally {
      setHiding(false);
    }
  }

  function handleMediaSelect(asset: MediaAsset) {
    if (asset.resourceType !== "image") return;

    updateField("image", asset.url);
    setMediaOpen(false);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/admin/banners"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-black/60 transition hover:text-[var(--maroon)]"
      >
        <ArrowLeft size={16} />
        Back to banners
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--maroon)]">
            Homepage assets
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--maroon)]">
            {isEditing ? "Edit banner" : "Add new banner"}
          </h1>
          <p className="mt-2 text-sm text-black/55">
            {isEditing
              ? "Update the banner content, image and display settings."
              : "Create a promotional banner for your storefront homepage."}
          </p>
        </div>

        {isEditing && (
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              draft.isActive
                ? "bg-green-50 text-green-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {draft.isActive ? "Active banner" : "Hidden banner"}
          </span>
        )}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-[var(--maroon)]">
                  Banner details
                </h2>
                <p className="mt-1 text-sm text-black/50">
                  Add the heading and supporting message.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="banner-title"
                    className="mb-2 block text-sm font-semibold text-black/75"
                  >
                    Banner title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="banner-title"
                    value={draft.title}
                    onChange={(event) =>
                      updateField("title", event.target.value)
                    }
                    placeholder="Enter banner title"
                    required
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="banner-subtitle"
                    className="mb-2 block text-sm font-semibold text-black/75"
                  >
                    Subtitle
                  </label>
                  <textarea
                    id="banner-subtitle"
                    value={draft.subtitle}
                    onChange={(event) =>
                      updateField("subtitle", event.target.value)
                    }
                    placeholder="Enter a short supporting message"
                    rows={4}
                    className="w-full resize-y rounded-xl border border-black/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="banner-link"
                    className="mb-2 flex items-center gap-2 text-sm font-semibold text-black/75"
                  >
                    <Link2 size={15} />
                    Destination link
                  </label>
                  <input
                    id="banner-link"
                    type="text"
                    value={draft.link ?? ""}
                    onChange={(event) =>
                      updateField("link", event.target.value || null)
                    }
                    placeholder="/shop or https://example.com"
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10"
                  />
                  <p className="mt-2 text-xs text-black/45">
                    Where customers should go when they click the banner.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-1 text-lg font-bold text-[var(--maroon)]">
                Display settings
              </h2>
              <p className="mb-5 text-sm text-black/50">
                Control the banner visibility and display order.
              </p>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="banner-order"
                    className="mb-2 block text-sm font-semibold text-black/75"
                  >
                    Sort order
                  </label>
                  <input
                    id="banner-order"
                    type="number"
                    value={draft.sortOrder}
                    onChange={(event) =>
                      updateField(
                        "sortOrder",
                        Number(event.target.value) || 0
                      )
                    }
                    className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-[var(--maroon)]"
                  />
                  <p className="mt-2 text-xs text-black/45">
                    Lower numbers appear first.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-black/75">
                    Visibility
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("isActive", !draft.isActive)
                    }
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                      draft.isActive
                        ? "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                        : "border-black/10 bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {draft.isActive ? (
                      <>
                        <Eye size={16} />
                        Active
                      </>
                    ) : (
                      <>
                        <EyeOff size={16} />
                        Hidden
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-[var(--maroon)]">
                  Banner image
                </h2>
                <p className="mt-1 text-sm text-black/50">
                  Upload an image or choose one from your media library.
                </p>
              </div>

              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-dashed border-black/20 bg-[#faf8f5]">
                {draft.image ? (
                  <Image
                    src={draft.image}
                    alt={draft.title || "Banner preview"}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-contain"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                    <ImagePlus
                      size={34}
                      className="mb-3 text-black/30"
                    />
                    <p className="text-sm font-semibold text-black/55">
                      No banner image selected
                    </p>
                    <p className="mt-1 text-xs text-black/40">
                      Your image preview will appear here.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-xl border border-black/10 p-3">
                  <p className="mb-2 text-xs font-bold text-black/65">
                    Upload new image
                  </p>
                  <ImageUpload
                    onUploaded={(url) => updateField("image", url)}
                  />
                </div>

                <div className="rounded-xl border border-black/10 p-3">
                  <p className="mb-2 text-xs font-bold text-black/65">
                    Select existing image
                  </p>
                  <button
                    type="button"
                    onClick={() => setMediaOpen(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--maroon)]/20 bg-[var(--maroon)]/5 px-3 py-3 text-sm font-bold text-[var(--maroon)] transition hover:bg-[var(--maroon)]/10"
                  >
                    <ImagePlus size={16} />
                    Open media library
                  </button>
                </div>
              </div>

              {draft.image && (
                <button
                  type="button"
                  onClick={() => updateField("image", null)}
                  className="mt-3 text-xs font-semibold text-red-600 hover:underline"
                >
                  Remove selected image
                </button>
              )}
            </section>

            <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-2 text-lg font-bold text-[var(--maroon)]">
                Preview information
              </h2>
              <div className="rounded-xl bg-[#faf8f5] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-black/40">
                  Banner heading
                </p>
                <p className="mt-2 font-serif text-xl font-bold text-[var(--maroon)]">
                  {draft.title || "Your banner title"}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-black/60">
                  {draft.subtitle || "Your banner subtitle will appear here."}
                </p>
                <p className="mt-3 break-all text-xs text-black/40">
                  Link: {draft.link || "No destination link"}
                </p>
              </div>
            </section>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
          <div>
            {isEditing && (
              <button
                type="button"
                onClick={handleHide}
                disabled={hiding || saving}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                {hiding ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <EyeOff size={16} />
                )}
                Hide banner
              </button>
            )}
          </div>

          <div className="ml-auto flex flex-wrap gap-3">
            <Link
              href="/admin/banners"
              className="rounded-xl border border-black/15 px-5 py-2.5 text-sm font-bold text-black/65 transition hover:bg-black/5"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving || hiding}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--maroon)] px-6 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Create banner"}
            </button>
          </div>
        </div>
      </form>

      {mediaOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[var(--maroon)]">
                  Select banner image
                </h2>
                <p className="mt-1 text-sm text-black/50">
                  Choose an image from your media library.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMediaOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-bold text-black/60 hover:bg-black/5"
              >
                Close
              </button>
            </div>

            <MediaPicker onSelect={handleMediaSelect} />
          </div>
        </div>
      )}
    </div>
  );
}
