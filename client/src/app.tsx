import { createBrowserRouter, type LoaderFunctionArgs, RouterProvider } from "react-router";
import { loadBody, loadSourceText } from "./state/spec/index.ts";
import { Bootstrap } from "./views/bootstrap.tsx";
import { CoreSection } from "./views/core/section.tsx";
import { Extension } from "./views/ext/extension.tsx";
import { Home } from "./views/index.tsx";
import { Layout } from "./views/layout.tsx";
import { NotFound } from "./views/not-found.tsx";
import { Opinions } from "./views/opinions.tsx";
import { Rules } from "./views/rules.tsx";
import { Source } from "./views/source.tsx";
import { Templates } from "./views/templates.tsx";

// Page bodies and source texts are loaded by route, so a page only downloads its own.
function bodyLoader({ request }: LoaderFunctionArgs) {
  return loadBody(getRoute(request));
}

function sourceLoader({ request }: LoaderFunctionArgs) {
  return loadSourceText(getRoute(request));
}

function getRoute(request: Request): string {
  return decodeURIComponent(new URL(request.url).pathname);
}

export const routes = [
  {
    element: <Layout />,
    // Shown while the first page's body loads; it takes one small request.
    HydrateFallback: () => null,
    children: [
      { index: true, loader: bodyLoader, element: <Home /> },
      { path: "core/:slug", loader: bodyLoader, element: <CoreSection /> },
      { path: "ext/:name", loader: bodyLoader, element: <Extension /> },
      { path: "rules", element: <Rules /> },
      { path: "opinions", element: <Opinions /> },
      { path: "templates", loader: bodyLoader, element: <Templates /> },
      { path: "bootstrap", loader: bodyLoader, element: <Bootstrap /> },
      { path: "source/*", loader: sourceLoader, element: <Source /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];

const router = createBrowserRouter(routes);

export function App() {
  return <RouterProvider router={router} />;
}
