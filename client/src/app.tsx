import { createBrowserRouter, RouterProvider } from "react-router";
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

export const routes = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: "core/:slug", element: <CoreSection /> },
      { path: "ext/:name", element: <Extension /> },
      { path: "rules", element: <Rules /> },
      { path: "opinions", element: <Opinions /> },
      { path: "templates", element: <Templates /> },
      { path: "bootstrap", element: <Bootstrap /> },
      { path: "source/*", element: <Source /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];

const router = createBrowserRouter(routes);

export function App() {
  return <RouterProvider router={router} />;
}
