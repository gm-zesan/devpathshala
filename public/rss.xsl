<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title><xsl:value-of select="/rss/channel/title"/></title>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml"/>
        <style>
          body { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #ffffff; color: #09090b; margin: 0; padding: 32px 20px; line-height: 1.6; }
          main { max-width: 760px; margin: 0 auto; }
          header { border-bottom: 1px solid #e4e4e7; padding-bottom: 20px; margin-bottom: 24px; }
          h1 { font-size: 24px; margin: 0 0 8px; }
          p { color: #52525b; margin: 0; font-size: 14px; }
          .note { margin-top: 12px; padding: 10px 12px; border: 1px solid #e4e4e7; border-radius: 8px; font-size: 13px; background: #fafafa; }
          article { border: 1px solid #e4e4e7; border-radius: 10px; padding: 16px; margin-bottom: 14px; }
          article h2 { font-size: 16px; margin: 0 0 6px; }
          article a { color: #09090b; text-decoration: none; }
          article a:hover { text-decoration: underline; }
          time { display: block; font-family: ui-monospace, monospace; font-size: 12px; color: #71717a; margin-bottom: 6px; }
          @media (prefers-color-scheme: dark) {
            body { background: #09090b; color: #fafafa; }
            header, article, .note { border-color: #27272a; }
            .note { background: #18181b; }
            p, time { color: #a1a1aa; }
            article a { color: #fafafa; }
          }
        </style>
      </head>
      <body>
        <main>
          <header>
            <h1><xsl:value-of select="/rss/channel/title"/></h1>
            <p><xsl:value-of select="/rss/channel/description"/></p>
            <div class="note">
              This is an RSS 2.0 feed. Copy the URL from your browser address bar into your RSS reader app.
            </div>
          </header>
          <xsl:for-each select="/rss/channel/item">
            <article>
              <time><xsl:value-of select="pubDate"/></time>
              <h2>
                <a>
                  <xsl:attribute name="href"><xsl:value-of select="link"/></xsl:attribute>
                  <xsl:value-of select="title"/>
                </a>
              </h2>
              <p><xsl:value-of select="description"/></p>
            </article>
          </xsl:for-each>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
