import "@fontsource-variable/manrope";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "./style.css";
export const metadata = {
  title: "Last Effort · Ôn thi VinAI",
  description: "Ôn tập Phase 1 và thi thử các Track 1, 2, 3, 4",
};
export default function Root({ children }) {
  return (
    <html lang="vi">
      <body>
        {children}
        <footer className="wrap credit">
          <span>Last Effort</span>
          <span>
            Phát triển bởi{" "}
            <a
              href="https://hoangvu.id.vn/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Hoàng Vũ ↗
            </a>
          </span>
        </footer>
      </body>
    </html>
  );
}
