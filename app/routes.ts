import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("digests/:date", "routes/digest.tsx"),
] satisfies RouteConfig;
