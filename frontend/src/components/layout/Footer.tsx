const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-container footer-content">
        <span className="brand brand-footer">
          <span>Organic</span>
        </span>

        <p>Fresh essentials, delivered with care.</p>

        <small>
          © {CURRENT_YEAR} Organic. All rights reserved. <br /> Created by Leno.
        </small>
      </div>
    </footer>
  );
}