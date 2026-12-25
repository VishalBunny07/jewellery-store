
import WebBannerManager from "@/components/admin/WebBannerManager";

export default function WebBannersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Web Banners
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Manage homepage and category banners, images, visibility,
          priority, and scheduling.
        </p>
      </div>

      <WebBannerManager />
    </div>
  );
}
