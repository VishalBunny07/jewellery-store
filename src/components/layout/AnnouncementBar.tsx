
"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

type Announcement = {
  id: number;
  message: string;
  displayMode: "STATIC" | "ANIMATED";
  sortOrder: number;
};

export default function AnnouncementBar() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    let isMounted = true;

    async function fetchAnnouncements() {
      try {
        const response = await fetch("/api/announcements", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch announcements");
        }

        const data = await response.json();

        if (isMounted) {
          setAnnouncements(data.announcements ?? []);
        }
      } catch (error) {
        console.error("Announcement bar error:", error);
      }
    }

    fetchAnnouncements();

    return () => {
      isMounted = false;
    };
  }, []);

  if (announcements.length === 0) {
    return null;
  }

  const staticAnnouncements = announcements.filter(
    (announcement) => announcement.displayMode === "STATIC"
  );

  const animatedAnnouncements = announcements.filter(
    (announcement) => announcement.displayMode === "ANIMATED"
  );

  // Repeat content inside each identical marquee group
  // so the track stays filled on wider screens.
  const marqueeItems = Array.from(
    { length: 6 },
    () => animatedAnnouncements
  ).flat();

  return (
    <div className="relative z-40 w-full bg-[#F3E8EC] text-[#5A303F]">
      {/* Static Announcements */}
      {staticAnnouncements.length > 0 && (
        <div className="flex min-h-9 items-center justify-center gap-3 px-3 py-2 text-center text-[10px] font-medium tracking-[0.08em] sm:text-xs">
          {staticAnnouncements.map((announcement, index) => (
            <span
              key={announcement.id}
              className="flex items-center gap-3"
            >
              {index > 0 && (
                <span className="text-[#B08A62]">•</span>
              )}

              <span>{announcement.message}</span>
            </span>
          ))}
        </div>
      )}

      {/* Animated Announcements */}
      {animatedAnnouncements.length > 0 && (
        <div className="announcement-viewport flex min-h-9 w-full items-center overflow-hidden py-2">
          <div className="announcement-track flex w-max">
            {[0, 1].map((group) => (
              <div
                key={group}
                className="announcement-group flex shrink-0 items-center"
                aria-hidden={group === 1}
              >
                {marqueeItems.map((announcement, index) => (
                  <span
                    key={`${group}-${announcement.id}-${index}`}
                    className="flex shrink-0 items-center gap-3 pr-12 text-[10px] font-medium tracking-[0.08em] sm:text-xs"
                  >
                    <span>{announcement.message}</span>
                    <ArrowRight
                      size={13}
                      className="shrink-0 text-[#B08A62]"
                    />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .announcement-track {
          animation: announcement-scroll 35s linear infinite;
          will-change: transform;
        }

        .announcement-viewport:hover .announcement-track {
          animation-play-state: paused;
        }

        @keyframes announcement-scroll {
          from {
            transform: translateX(0);
          }

          to {
            transform: translateX(-50%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .announcement-track {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
