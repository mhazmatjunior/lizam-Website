import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import StoreShell from "@/app/components/StoreShell";
import { listSeoProducts } from "@/lib/seo";
import { pageMeta } from "@/lib/page-meta";
import { OCT7_HREF, productHref } from "@/data/store";

// Not cached: a cached redirect is sent with its Location header twice.
export const dynamic = "force-dynamic";

export const metadata = pageMeta({
  title: "Shop",
  description: "Fragrances by Raanae, made in Pakistan. Free delivery and cash on delivery nationwide.",
  path: "/products",
});

/** With one product there is nothing to browse, so go straight to it. */
export default async function ProductsPage() {
  const products = await listSeoProducts();
  if (products.length <= 1) redirect(OCT7_HREF);

  return (
    <StoreShell>
      <section className="section">
        <div className="wrap">
          <h1 className="title" style={{ marginBottom: 48 }}>Shop</h1>
          <div className="two">
            {products.map((p) => (
              <Link key={p.id} href={productHref(p.id)} style={{ textDecoration: "none" }} className="stack-s">
                <div className="print"><Image src={p.image || "/oct7/bottle.webp"} alt={p.name} width={1100} height={1375} sizes="45vw" /></div>
                <h2 className="sub">{p.name}</h2>
                <p className="mono">Rs {p.price.toLocaleString("en-US")}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
