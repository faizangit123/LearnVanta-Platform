import React from "react";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";

const MainLayout = ({ children, hideFooter = false }) => {
  const styles = {
    layout: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
    },
    main: {
      flex: 1,
      paddingTop: 'var(--lv-top)',
    },
  };

  return (
    <div style={styles.layout}>
      <Header />
      <main style={styles.main} onErrorCapture={event => {
        const img = event.target;
        if (img.tagName === "IMG" && !img.src.endsWith("/placeholder.svg")) {
          img.removeAttribute("srcset");
          img.src = "/placeholder.svg";
        }
      }}>{children}</main>
      {!hideFooter && <Footer />}
    </div>
  );
};

export default MainLayout;
