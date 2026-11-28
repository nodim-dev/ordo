import { createBrowserRouter, RouterProvider } from "react-router";
import { Bootstrap } from "./views/bootstrap";
import { CoreSection } from "./views/core/section";
import { Extension } from "./views/ext/extension";
import { Home } from "./views/index";
import { Layout } from "./views/layout";
import { NotFound } from "./views/not-found";
import { Opinions } from "./views/opinions";
import { Rules } from "./views/rules";
import { Source } from "./views/source";
import { Templates } from "./views/templates";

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
