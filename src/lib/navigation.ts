export interface NavRouteItem {
  href: string;
  key:
    | "home"
    | "plan"
    | "trips"
    | "dashboard"
    | "itinerary"
    | "budget"
    | "destinations"
    | "hotel"
    | "transportation"
    | "gallery"
    | "checklist"
    | "members"
    | "map"
    | "notifications"
    | "admin";
  group: "platform" | "planning" | "coordination";
}

export const ALL_ROUTES: NavRouteItem[] = [
  { href: "/", key: "home", group: "platform" },
  { href: "/plan", key: "plan", group: "platform" },
  { href: "/trips", key: "trips", group: "platform" },
  { href: "/dashboard", key: "dashboard", group: "planning" },
  { href: "/itinerary", key: "itinerary", group: "planning" },
  { href: "/budget", key: "budget", group: "planning" },
  { href: "/destinations", key: "destinations", group: "planning" },
  { href: "/hotel", key: "hotel", group: "planning" },
  { href: "/transportation", key: "transportation", group: "planning" },
  { href: "/gallery", key: "gallery", group: "coordination" },
  { href: "/checklist", key: "checklist", group: "coordination" },
  { href: "/members", key: "members", group: "coordination" },
  { href: "/map", key: "map", group: "coordination" },
  { href: "/notifications", key: "notifications", group: "coordination" },
  { href: "/admin", key: "admin", group: "coordination" },
];

export const PLATFORM_NAV_ROUTES = ALL_ROUTES.filter(
  (r) => r.group === "platform"
);
export const PLANNING_NAV_ROUTES = ALL_ROUTES.filter(
  (r) => r.group === "planning"
);
export const COORDINATION_NAV_ROUTES = ALL_ROUTES.filter(
  (r) => r.group === "coordination"
);
