/**
 * Structured data for search engines, as a JSON-LD script tag. `<` is escaped
 * so no string inside can close the script early.
 */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
