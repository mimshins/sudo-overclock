import { cx } from "@repo/shared/lib/cx";
import type { ReactNode } from "react";

import { displayFont, monoFont } from "./fonts.ts";
import { pageMetadata } from "./metadata.ts";
import { SiteFooter } from "./site-footer.tsx";
import { SiteHeader } from "./site-header.tsx";
import { AUTHOR_NAME, SITE_NAME, SITE_URL } from "./site.ts";
import { SkipLink } from "./skip-link.tsx";
import { THEME_INIT_SCRIPT } from "./theme.ts";

import "./globals.css";

export const metadata = {
  ...pageMetadata({}),
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR_NAME }],
  creator: AUTHOR_NAME,
};

const themeScriptProp = { __html: THEME_INIT_SCRIPT } as const;

type RootLayoutProps = {
  readonly children: ReactNode;
};

const RootLayout = (props: RootLayoutProps): ReactNode => {
  const { children } = props;
  return (
    <html
      lang="en"
      className={cx(displayFont.variable, monoFont.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={themeScriptProp} />
      </head>
      <body>
        <SkipLink />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
};

export default RootLayout;
