export interface NavRouteItem {
  href: string;
  key:
    | "home"
    | "dashboard"
    | "itinerary"
    | "budget"
    | "destinations"
    | "hotel"
    | "transportation"
    | "gallery"
    | "checklist"
    | "members"
    | "gps"
    | "notifications"
    | "admin";
  group: "primary" | "logistics" | "family";
}

export const ALL_ROUTES: NavRouteItem[] = [
  { href: "/", key: "home", group: "primary" },
  { href: "/dashboard", key: "dashboard", group: "primary" },
  { href: "/itinerary", key: "itinerary", group: "primary" },
  { href: "/budget", key: "budget", group: "primary" },
  { href: "/destinations", key: "destinations", group: "primary" },
  { href: "/hotel", key: "hotel", group: "logistics" },
  { href: "/transportation", key: "transportation", group: "logistics" },
  { href: "/gallery", key: "gallery", group: "logistics" },
  { href: "/checklist", key: "checklist", group: "logistics" },
  { href: "/members", key: "members", group: "family" },
  { href: "/gps", key: "gps", group: "family" },
  { href: "/notifications", key: "notifications", group: "family" },
  { href: "/admin", key: "admin", group: "family" },
];

export const PRIMARY_NAV_ROUTES = ALL_ROUTES.filter(
  (r) => r.group === "primary"
);
export const LOGISTICS_NAV_ROUTES = ALL_ROUTES.filter(
  (r) => r.group === "logistics"
);
export const FAMILY_NAV_ROUTES = ALL_ROUTES.filter((r) => r.group === "family");
