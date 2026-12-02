import React from "react";
import ReactDOM from "react-dom/client";
import { EventList } from "./components/EventList";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><EventList /></React.StrictMode>,
);
