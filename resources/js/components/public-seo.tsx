import { Head } from '@inertiajs/react';

type PublicSeoProps = {
    title: string;
    description: string;
    canonicalUrl?: string;
    keywords?: string;
    jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
};

export function PublicSeo({
    title,
    description,
    canonicalUrl,
    keywords,
    jsonLd,
}: PublicSeoProps) {
    const fullTitle = title.includes('Inventrack') ? title : `${title} — Inventrack`;
    const imageUrl = '/web-app-manifest-512x512.png';

    return (
        <Head title={fullTitle}>
            <meta head-key="description" name="description" content={description} />
            {keywords && <meta head-key="keywords" name="keywords" content={keywords} />}
            <meta head-key="robots" name="robots" content="index, follow" />
            {canonicalUrl && (
                <link head-key="canonical" rel="canonical" href={canonicalUrl} />
            )}

            {/* Open Graph */}
            <meta head-key="og:type" property="og:type" content="website" />
            <meta head-key="og:site_name" property="og:site_name" content="Inventrack" />
            <meta head-key="og:locale" property="og:locale" content="id_ID" />
            <meta head-key="og:title" property="og:title" content={fullTitle} />
            <meta head-key="og:description" property="og:description" content={description} />
            {canonicalUrl && (
                <meta head-key="og:url" property="og:url" content={canonicalUrl} />
            )}
            <meta head-key="og:image" property="og:image" content={imageUrl} />
            <meta head-key="og:image:alt" property="og:image:alt" content="Logo Inventrack" />

            {/* Twitter Card */}
            <meta head-key="twitter:card" name="twitter:card" content="summary" />
            <meta head-key="twitter:title" name="twitter:title" content={fullTitle} />
            <meta head-key="twitter:description" name="twitter:description" content={description} />
            <meta head-key="twitter:image" name="twitter:image" content={imageUrl} />

            {/* Structured Data (JSON-LD) */}
            {jsonLd && (
                <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
            )}
        </Head>
    );
}
