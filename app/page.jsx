import Portfolio from "../components/Portfolio";
import { getSiteContent } from "../lib/backend/site-content.mjs";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const content = await getSiteContent();
  return {
    title: content.metaTitle,
    description: content.metaDescription,
  };
}

export default async function Page() {
  const siteContent = await getSiteContent();
  return <Portfolio siteContent={siteContent} />;
}
