import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";  // Added
import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications"; // Added
import React, { Component, type ReactNode } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { theme } from "./theme";
import { ReportPage } from "./pages/Report";
import { HomePage } from "./pages/Home";
import { LoginPage } from "./pages/Login";
import { UploadPage } from "./pages/Upload";
import { SampleReportPage } from "./pages/SampleReport";
import { GuestUploadPage } from "./pages/GuestUpload";
import { GuestReportPage } from "./pages/GuestReport";
import { RegisterPage } from "./pages/Register";
import { OAuthCallbackPage } from "./pages/OAuthCallback";
import { AuthProvider } from "./api/auth.context";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Header } from "./components/layout/Header";

console.log("🚀 [DEBUG] Restoring main.tsx with ErrorBoundary...");

class GlobalErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  componentDidCatch(error: any, info: any) {
    console.error("🔥 [FATAL] GlobalErrorBoundary Caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20, color: "red", fontFamily: "sans-serif" }}>
          <h1>Something went wrong.</h1>
          <pre>{this.state.error?.toString()}</pre>
          <pre>{this.state.error?.stack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

try {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <GlobalErrorBoundary>
        <MantineProvider theme={theme}>
          <Notifications position="top-right" autoClose={5000} />
          <AuthProvider>
            <BrowserRouter>
              <Header />
              <main style={{ paddingTop: 60 }}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/sample-report" element={<SampleReportPage />} />
                  <Route path="/guest-upload" element={<GuestUploadPage />} />
                  <Route path="/guest-report" element={<GuestReportPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
                  <Route path="/report" element={<ProtectedRoute><ReportPage /></ProtectedRoute>} />
                  <Route path="/upload" element={<ProtectedRoute><UploadPage /></ProtectedRoute>} />
                </Routes>
              </main>
            </BrowserRouter>
          </AuthProvider>
        </MantineProvider>
      </GlobalErrorBoundary>
    </React.StrictMode>
  );
} catch (e) {
  console.error("🔥 [FATAL] Synchronous Render Error:", e);
  document.body.innerHTML = "<h1>Synchronous Render Error</h1><pre>" + String(e) + "</pre>";
}
