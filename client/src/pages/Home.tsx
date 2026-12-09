import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  CreditCard,
  Eye,
  ImagePlus,
  LockKeyhole,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";

type Product = {
  id: number;
  name: string;
  price: number;
  originalPrice?: number | null;
  imageUrl: string;
  gallery: string[];
  description?: string | null;
  category: string;
  available: boolean;
  stock: number;
  featured: boolean;
  badge?: string | null;
};

type DraftProduct = {
  id?: number;
  name: string;
  price: string;
  originalPrice: string;
  imageUrl: string;
  gallery: string[];
  description: string;
  category: string;
  available: boolean;
  stock: string;
  featured: boolean;
  badge: string;
};

type CartLine = { product: Product; quantity: number };

const fallbackHero = "https://dcdn-us.mitiendanube.com/stores/008/364/152/products/img_4219-f5601bf11976ff930717953676239888-480-0.webp";
const WHATSAPP_NUMBER = "543863456336";
const STATIC_MODE = import.meta.env.VITE_STATIC_MODE === "true";

const arsFormatter = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const money = (value: number) => value > 0 ? arsFormatter.format(value) : "Consultar";
const whatsappUrl = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
const productWhatsAppMessages = (product: Product) => [
  { label: "Consultar disponibilidad", message: `Hola, ¿tenés disponible este producto? ${product.name} - ${money(product.price)}` },
  { label: "Quiero comprarlo", message: `Hola, quiero comprar este producto: ${product.name} - ${money(product.price)}.` },
  { label: "Medios de pago", message: `Hola, ¿me pasás los medios de pago para el ${product.name}?` },
  { label: "Costo de envío", message: `Hola, ¿cuánto sale el envío del ${product.name}?` },
  { label: "Reservarlo", message: `Hola, quiero reservar el ${product.name}.` },
];

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "No pudimos completar la acción");
  return payload as T;
}

async function imageFileToDataUrl(file: File): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => { URL.revokeObjectURL(objectUrl); resolve(element); };
    element.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("No se pudo leer la imagen")); };
    element.src = objectUrl;
  });
  const maxDimension = 1600;
  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar la imagen");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("No se pudo comprimir la imagen")), "image/webp", .84));
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo preparar la imagen"));
    reader.readAsDataURL(blob);
  });
}

const ProductCard = memo(function ProductCard({ product, onOpen, onAdd }: { product: Product; onOpen: (product: Product) => void; onAdd: (product: Product) => void }) {
  const discount = product.originalPrice && product.originalPrice > product.price ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
  return (
    <article className="product-card group">
      <button className="product-image-wrap" onClick={() => onOpen(product)} aria-label={`Ver ${product.name}`}>
        {(product.badge || product.featured || product.stock <= 2) && <span className="product-ribbon">{product.badge || (product.stock <= 2 ? "Últimas unidades" : "Selección Velska")}</span>}
        <img src={product.imageUrl || fallbackHero} alt={product.name} className="product-image" loading="lazy" decoding="async" />
        <span className="product-view"><Eye size={15} /> Ver pieza</span>
      </button>
      <div className="product-info">
        <div>
          <p className="eyebrow">{product.category}</p>
          <h3>{product.name}</h3>
        </div>
        <div className="product-bottomline">
          <strong>{money(product.price)} {discount > 0 && <del>{money(product.originalPrice || 0)}</del>}</strong>
          <button className="add-button" onClick={() => onAdd(product)} aria-label={`Agregar ${product.name}`}><Plus size={17} /></button>
        </div>
      </div>
    </article>
  );
});

function AdminPanel({ open, onClose, products, onChanged }: { open: boolean; onClose: () => void; products: Product[]; onChanged: () => Promise<void> }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [logging, setLogging] = useState(false);
  const [draft, setDraft] = useState<DraftProduct | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [passwordEditor, setPasswordEditor] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (!open) return;
    api<{ authenticated: boolean }>("/api/admin/status").then(result => setAuthenticated(result.authenticated)).catch(() => setAuthenticated(false));
  }, [open]);

  const startNew = () => {
    setImageFiles([]);
    setDraft({ name: "", price: "", originalPrice: "", imageUrl: "", gallery: [], description: "Una pieza elegida para sumar presencia a todos los días.", category: "Relojes", available: true, stock: "5", featured: false, badge: "" });
  };

  const edit = (product: Product) => {
    setImageFiles([]);
    setDraft({ id: product.id, name: product.name, price: String(product.price || ""), originalPrice: String(product.originalPrice || ""), imageUrl: product.imageUrl, gallery: product.gallery || [product.imageUrl], description: product.description || "", category: product.category, available: product.available, stock: String(product.stock ?? 5), featured: product.featured, badge: product.badge || "" });
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.name.trim() || (!draft.imageUrl && !draft.gallery.length && !imageFiles.length)) return toast.error("Falta el nombre o la imagen del producto");
    setSaving(true);
    try {
      let gallery = draft.gallery.filter(Boolean);
      for (const imageFile of imageFiles) {
        const dataUrl = await imageFileToDataUrl(imageFile);
        const fileName = `${imageFile.name.replace(/\.[^/.]+$/, "") || "velska"}.webp`;
        const upload = await api<{ url: string }>("/api/admin/upload", { method: "POST", body: JSON.stringify({ dataUrl, fileName }) });
        gallery.push(upload.url);
      }
      const imageUrl = draft.imageUrl || gallery[0] || "";
      const finalGallery = [imageUrl, ...gallery.filter(url => url !== imageUrl)].filter(Boolean);
      const payload = { ...draft, imageUrl, gallery: finalGallery, price: Number(draft.price) || 0, originalPrice: Number(draft.originalPrice) || 0, stock: Number(draft.stock) || 0 };
      await api(draft.id ? `/api/admin/products/${draft.id}` : "/api/admin/products", { method: draft.id ? "PUT" : "POST", body: JSON.stringify(payload) });
      toast.success(draft.id ? "Producto actualizado" : "Producto agregado");
      setDraft(null);
      setImageFiles([]);
      await onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product: Product) => {
    if (!window.confirm(`¿Quitar ${product.name} del catálogo?`)) return;
    try {
      await api(`/api/admin/products/${product.id}`, { method: "DELETE" });
      toast.success("Producto quitado del catálogo");
      await onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo quitar");
    }
  };

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    setLogging(true);
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) });
      setAuthenticated(true);
      setPassword("");
      toast.success("Panel desbloqueado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Contraseña incorrecta");
    } finally {
      setLogging(false);
    }
  };

  const logout = async () => {
    await api("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setDraft(null);
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await api("/api/admin/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
      toast.success("Contraseña cambiada");
      setCurrentPassword("");
      setNewPassword("");
      setPasswordEditor(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cambiar la contraseña");
    }
  };

  if (!open) return null;
  return (
    <div className="admin-overlay" role="dialog" aria-modal="true" aria-label="Panel de Velska">
      <aside className="admin-panel">
        <div className="admin-heading">
          <div><p className="eyebrow">Área privada</p><h2>Panel Velska</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar panel"><X size={20} /></button>
        </div>
        {!authenticated ? (
          <form className="admin-login" onSubmit={login}>
            <div className="admin-lock"><LockKeyhole size={22} /></div>
            <p className="eyebrow">Solo para el creador</p>
            <h3>Entrá a tu tienda</h3>
            <p>Desde acá podés cambiar precios, fotos y productos. La contraseña se valida de forma privada.</p>
            <label>Contraseña<input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Ingresá tu contraseña" autoFocus /></label>
            <button className="primary-button full" disabled={logging}>{logging ? "Verificando…" : "Desbloquear panel"}<ArrowRight size={16} /></button>
          </form>
        ) : (
          <div className="admin-content">
            <div className="admin-toolbar"><div><p className="eyebrow">Catálogo</p><p className="admin-count">{products.length} productos activos</p></div><div className="toolbar-actions"><button className="ghost-button" onClick={() => setPasswordEditor(value => !value)}>Contraseña</button><button className="ghost-button" onClick={logout}>Cerrar sesión</button><button className="primary-button small" onClick={startNew}><Plus size={16} /> Nuevo</button></div></div>
            {passwordEditor && <form className="password-editor" onSubmit={changePassword}><label>Contraseña actual<input type="password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} /></label><label>Nueva contraseña<input type="password" minLength={8} value={newPassword} onChange={event => setNewPassword(event.target.value)} /></label><button className="primary-button small">Guardar contraseña</button></form>}
            {draft && <div className="product-editor">
              <div className="editor-title"><div><p className="eyebrow">{draft.id ? "Editar producto" : "Nuevo producto"}</p><h3>{draft.name || "Producto sin nombre"}</h3></div><button className="icon-button" onClick={() => setDraft(null)}><X size={17} /></button></div>
              <div className="editor-grid">
                <label>Nombre<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} placeholder="Ej. Reloj Classic" /></label>
                <label>Precio de venta<input type="number" min="0" step="1000" value={draft.price} onChange={event => setDraft({ ...draft, price: event.target.value })} placeholder="15000" /></label>
                <label>Precio anterior <span className="field-hint">opcional</span><input type="number" min="0" step="1000" value={draft.originalPrice} onChange={event => setDraft({ ...draft, originalPrice: event.target.value })} placeholder="18000" /></label>
                <label>Stock disponible<input type="number" min="0" step="1" value={draft.stock} onChange={event => setDraft({ ...draft, stock: event.target.value })} placeholder="5" /></label>
                <label className="wide">Descripción<textarea value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} rows={3} /></label>
                <label>Categoría<select value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value })}><option>Relojes</option><option>Accesorios</option><option>Ediciones especiales</option></select></label>
                <label>Fotos desde el dispositivo<div className="file-input"><ImagePlus size={16} /><span>{imageFiles.length ? `${imageFiles.length} fotos elegidas` : "Elegir una o varias"}</span><input type="file" accept="image/*" multiple onChange={event => setImageFiles(Array.from(event.target.files || []))} /></div></label>
                <label>Etiqueta <span className="field-hint">ej. Más vendido</span><input value={draft.badge} onChange={event => setDraft({ ...draft, badge: event.target.value })} placeholder="Nueva colección" /></label>
                <label className="wide">URL de imagen principal<input value={draft.imageUrl} onChange={event => setDraft({ ...draft, imageUrl: event.target.value, gallery: [event.target.value, ...draft.gallery.slice(1)] })} placeholder="https://…" /></label>
                <label className="wide">URLs de fotos adicionales <span className="field-hint">una por línea</span><textarea value={draft.gallery.slice(1).join("\n")} onChange={event => setDraft({ ...draft, gallery: [draft.imageUrl, ...event.target.value.split("\n").map(value => value.trim()).filter(Boolean)] })} rows={2} placeholder="https://…" /></label>
              </div>
              <div className="editor-options"><label className="check-label"><input type="checkbox" checked={draft.available} onChange={event => setDraft({ ...draft, available: event.target.checked })} /> Disponible</label><label className="check-label"><input type="checkbox" checked={draft.featured} onChange={event => setDraft({ ...draft, featured: event.target.checked })} /> Selección Velska</label></div>
              <div className="editor-actions"><button className="ghost-button" onClick={() => setDraft(null)}>Cancelar</button><button className="primary-button" onClick={save} disabled={saving}>{saving ? "Guardando…" : "Guardar producto"}</button></div>
            </div>}
            <div className="admin-list">{products.map(product => <div className="admin-row" key={product.id}><img src={product.imageUrl} alt="" /><div className="admin-row-main"><strong>{product.name}</strong><span>{money(product.price)} · {product.stock} en stock · {product.available ? "Visible" : "Oculto"}</span></div><button className="icon-button" onClick={() => edit(product)} aria-label={`Editar ${product.name}`}><Sparkles size={16} /></button><button className="icon-button danger" onClick={() => remove(product)} aria-label={`Eliminar ${product.name}`}><Trash2 size={16} /></button></div>)}</div>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("featured");
  const [query, setQuery] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [selected, setSelected] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [modalImage, setModalImage] = useState<string | null>(null);
  const [buyer, setBuyer] = useState({ name: "", phone: "", city: "", address: "", note: "" });

  const loadProducts = async () => {
    try {
      const result = await api<{ products: Product[] }>("/api/catalog/products");
      setProducts(result.products);
    } catch {
      try {
        const response = await fetch("/catalog.json");
        if (!response.ok) throw new Error("No se pudo cargar el catálogo estático");
        const result = await response.json() as { products: Product[] };
        setProducts(result.products);
      } catch {
        toast.error("No pudimos cargar la colección");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter(product => {
      if (!product.available || product.stock === 0 || !product.name.toLowerCase().includes(query.toLowerCase())) return false;
      if (collectionFilter === "budget") return product.price <= 15000;
      if (collectionFilter === "bestsellers") return product.featured;
      if (collectionFilter === "last-units") return product.stock <= 2;
      return true;
    });
    if (sort === "price-asc") return [...filtered].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...filtered].sort((a, b) => b.price - a.price);
    if (sort === "az") return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [products, query, sort, collectionFilter]);

  const addToCart = useCallback((product: Product) => {
    const existing = cart.find(line => line.product.id === product.id);
    if (existing && existing.quantity >= product.stock) {
      toast.error(`Solo quedan ${product.stock} unidades de ${product.name}`);
      return;
    }
    setCart(lines => {
      return existing ? lines.map(line => line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line) : [...lines, { product, quantity: 1 }];
    });
    toast.success(`${product.name} se sumó a tu selección`);
  }, [cart]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cart.reduce((sum, line) => sum + line.quantity * line.product.price, 0);
  const heroProduct = products.find(product => product.featured) || products[0];
  const heroImage = heroProduct?.imageUrl || fallbackHero;
  const orderMessage = `Hola, quiero comprar estos productos: ${cart.map(line => `${line.quantity}x ${line.product.name} (${money(line.product.price)} c/u)`).join(", ")}. Total estimado: ${money(cartTotal)}.\n\nMis datos:\nNombre: ${buyer.name}\nTeléfono: ${buyer.phone}\nCiudad: ${buyer.city}\nDirección: ${buyer.address}\n${buyer.note ? `Nota: ${buyer.note}` : ""}`;

  const updateQuantity = useCallback((id: number, delta: number) => setCart(lines => lines.map(line => line.product.id === id ? { ...line, quantity: Math.min(line.product.stock, Math.max(0, line.quantity + delta)) } : line).filter(line => line.quantity > 0)), []);
  const openProduct = useCallback((product: Product) => { setSelected(product); setModalImage(product.imageUrl); }, []);

  return (
    <div className="site-shell">
      <div className="announcement"><span>VELSKA / TIEMPO BIEN ELEGIDO</span><span>Envíos coordinados a todo el país · Atención personalizada</span></div>
      <header className="site-header"><a className="brand" href="#inicio" aria-label="Velska inicio"><span>VELSKA</span><i /></a><nav><a href="#coleccion">Colección</a><a href="#confianza">Por qué Velska</a><a href="#preguntas">Preguntas</a></nav><button className="cart-trigger" onClick={() => setCartOpen(true)}><ShoppingBag size={18} /><span>Tu selección</span>{cartCount > 0 && <b>{cartCount}</b>}</button></header>

      <main>
        <section className="hero" id="inicio"><div className="hero-copy"><p className="eyebrow">Relojes elegidos para vos</p><h1>El tiempo también se viste.</h1><p className="hero-text">Piezas con presencia, precios honestos y una atención que se nota desde el primer mensaje.</p><a href="#coleccion" className="primary-button">Ver la colección <ArrowRight size={17} /></a><div className="hero-note"><span className="line" /><span>Desde $15.000</span><span>·</span><span>Compra cuidada</span></div></div><div className="hero-visual"><div className="hero-orbit" /><div className="hero-image-frame"><img src={heroImage} alt={heroProduct?.name || "Reloj Velska"} decoding="async" fetchPriority="high" /></div><div className="hero-caption"><span>01 / selección</span><strong>{heroProduct?.name || "La colección"}</strong></div><div className="hero-stamp">V<br />K<br />S</div></div></section>

        <section className="trust-strip" id="confianza"><div><Truck size={20} /><span><strong>Envíos coordinados</strong><small>Te acompañamos hasta que llegue</small></span></div><div><ShieldCheck size={20} /><span><strong>Compra segura</strong><small>Atención clara antes de pagar</small></span></div><div><Clock3 size={20} /><span><strong>Respuesta humana</strong><small>Te respondemos por WhatsApp</small></span></div><div><CreditCard size={20} /><span><strong>Pago acordado</strong><small>Lo coordinás directamente por chat</small></span></div></section>

        <section className="collection-section" id="coleccion"><div className="section-intro"><div><p className="eyebrow">La colección</p><h2>Un reloj cambia la forma de llevar el día.</h2></div><p>Modelos para todos los estilos. Elegí por nombre, mirá los detalles y encontrá el que te acompaña.</p></div><div className="collection-highlights"><button onClick={() => setCollectionFilter("budget")}><span>01</span><strong>Desde $15.000</strong><small>Precios para empezar</small></button><button onClick={() => setCollectionFilter("bestsellers")}><span>02</span><strong>Más vendidos</strong><small>Los elegidos de Velska</small></button><button onClick={() => setCollectionFilter("last-units")}><span>03</span><strong>Últimas unidades</strong><small>Stock marcado en el panel</small></button></div><div className="collection-controls"><div className="search-field"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por nombre" /></div><div className="collection-tabs"><button className={collectionFilter === "all" ? "active" : ""} onClick={() => setCollectionFilter("all")}>Todos</button><button className={collectionFilter === "budget" ? "active" : ""} onClick={() => setCollectionFilter("budget")}>Desde $15.000</button><button className={collectionFilter === "bestsellers" ? "active" : ""} onClick={() => setCollectionFilter("bestsellers")}>Más vendidos</button><button className={collectionFilter === "last-units" ? "active" : ""} onClick={() => setCollectionFilter("last-units")}>Últimas unidades</button></div><label className="sort-field"><ArrowDownUp size={16} /><span>Ordenar</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="featured">Destacados</option><option value="price-asc">Precio: menor a mayor</option><option value="price-desc">Precio: mayor a menor</option><option value="az">A - Z</option></select><ChevronDown size={15} /></label></div>{loading ? <div className="empty-state">Cargando la colección…</div> : visibleProducts.length === 0 ? <div className="empty-state">No encontramos productos en esta selección todavía.</div> : <div className="product-grid">{visibleProducts.map(product => <ProductCard key={product.id} product={product} onOpen={openProduct} onAdd={addToCart} />)}</div>}</section>

        <section className="editorial-banner"><div><p className="eyebrow">Elegí sin apuro</p><h2>Lo bueno se reconoce en los detalles.</h2><p>Un reloj acompaña conversaciones, viajes y momentos que quedan. Por eso en Velska elegimos piezas que se sienten bien puestas.</p></div><div className="banner-mark">V<span>/</span>S</div></section>
        <section className="faq-section" id="preguntas"><div><p className="eyebrow">Antes de elegir</p><h2>Preguntas simples,<br />respuestas claras.</h2></div><div className="faq-list"><details open><summary>¿Cómo coordino mi compra? <Plus size={17} /></summary><p>Sumá tus favoritos a la selección y escribinos. Te confirmamos disponibilidad, medios de pago y envío antes de cerrar el pedido.</p></details><details><summary>¿Hacen envíos? <Plus size={17} /></summary><p>Coordinamos entregas y envíos a todo el país. La forma más conveniente depende de tu localidad y del producto.</p></details><details><summary>¿Puedo consultar antes de comprar? <Plus size={17} /></summary><p>Claro. Queremos que compres con tranquilidad, así que podés preguntar por medidas, colores o disponibilidad.</p></details></div></section>
      </main>

      <footer className="site-footer"><div className="footer-brand"><a className="brand" href="#inicio"><span>VELSKA</span><i /></a><p>Tiempo bien elegido.</p></div><div><p className="eyebrow">Navegación</p><a href="#coleccion">Colección</a><a href="#confianza">Confianza</a></div><div><p className="eyebrow">Atención</p><p>Respondemos tus consultas<br />con calma y claridad.</p></div><div className="footer-end">© {new Date().getFullYear()} Velska</div></footer>

      {!STATIC_MODE && <><button className="admin-fab" onClick={() => setAdminOpen(true)}><LockKeyhole size={15} /><span>Panel creador</span></button><AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} products={products} onChanged={loadProducts} /></>}

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="product-modal" onClick={event => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)}><X size={18} /></button>
            <div className="modal-image">
              <img src={modalImage || selected.imageUrl} alt={selected.name} />
              <div className="modal-thumbnails">
                {(selected.gallery?.length ? selected.gallery : [selected.imageUrl]).map((image, index) => (
                  <button key={`${image}-${index}`} onClick={() => setModalImage(image)} aria-label={`Ver foto ${index + 1} de ${selected.name}`}><img src={image} alt="" /></button>
                ))}
              </div>
            </div>
            <div className="modal-copy">
              <p className="eyebrow">{selected.category} · Velska</p>
              <h2>{selected.name}</h2>
              <strong className="modal-price">{money(selected.price)} {selected.originalPrice && selected.originalPrice > selected.price && <del>{money(selected.originalPrice)}</del>}</strong>
              <p>{selected.description}</p>
              <div className="modal-trust"><span><Check size={14} /> {selected.stock > 0 ? `${selected.stock} en stock` : "Sin stock"}</span><span><ShieldCheck size={14} /> Compra cuidada</span></div>
              <button className="primary-button full" onClick={() => { addToCart(selected); setSelected(null); setCartOpen(true); }}>Sumarlo a tu selección <ShoppingBag size={16} /></button>
              <div className="whatsapp-block">
                <p className="eyebrow">Mensajes rápidos</p>
                <a className="whatsapp-primary" href={whatsappUrl(productWhatsAppMessages(selected)[0].message)} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Hola, ¿tenés disponible este producto?</a>
                <div className="quick-messages">{productWhatsAppMessages(selected).slice(1).map(option => <a key={option.label} href={whatsappUrl(option.message)} target="_blank" rel="noreferrer">{option.label}<ArrowRight size={13} /></a>)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="cart-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" onClick={event => event.stopPropagation()}>
            <div className="drawer-heading"><div><p className="eyebrow">Tu selección</p><h2>{cartCount} {cartCount === 1 ? "pieza" : "piezas"}</h2></div><button className="icon-button" onClick={() => setCartOpen(false)}><X size={20} /></button></div>
            {cart.length === 0 ? <div className="empty-cart"><ShoppingBag size={28} /><p>Tu selección todavía está vacía.</p><button className="ghost-button" onClick={() => setCartOpen(false)}>Ver colección</button></div> : <>
              <div className="cart-lines">{cart.map(line => <div className="cart-line" key={line.product.id}><img src={line.product.imageUrl} alt="" /><div><strong>{line.product.name}</strong><span>{money(line.product.price)} · {line.quantity} unidad{line.quantity === 1 ? "" : "es"}</span><div className="quantity"><button onClick={() => updateQuantity(line.product.id, -1)}><Minus size={13} /></button><span>{line.quantity}</span><button onClick={() => updateQuantity(line.product.id, 1)}><Plus size={13} /></button></div></div><button className="line-remove" onClick={() => updateQuantity(line.product.id, -line.quantity)}><Trash2 size={15} /></button></div>)}</div>
              <div className="cart-total"><span>Subtotal</span><strong>{money(cartTotal)}</strong></div>
              <button className="whatsapp-primary full-link" onClick={() => { setCheckoutOpen(true); setCheckoutReady(false); }}>Continuar con mis datos <MessageCircle size={17} /></button>
              <p className="cart-caption">Te pedimos unos datos para armar el mensaje completo y coordinar por WhatsApp.</p>
            </>}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="checkout-backdrop" onClick={() => setCheckoutOpen(false)}>
          <div className="checkout-card" onClick={event => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setCheckoutOpen(false)}><X size={18} /></button>
            <p className="eyebrow">Último paso</p><h2>Coordinemos tu pedido.</h2>
            {!checkoutReady ? <form onSubmit={event => { event.preventDefault(); setCheckoutReady(true); }}>
              <label>Nombre<input required value={buyer.name} onChange={event => setBuyer({ ...buyer, name: event.target.value })} placeholder="Tu nombre" /></label>
              <label>Teléfono<input required value={buyer.phone} onChange={event => setBuyer({ ...buyer, phone: event.target.value })} placeholder="Tu WhatsApp" /></label>
              <label>Ciudad<input required value={buyer.city} onChange={event => setBuyer({ ...buyer, city: event.target.value })} placeholder="¿Dónde estás?" /></label>
              <label>Dirección <span className="field-hint">opcional</span><input value={buyer.address} onChange={event => setBuyer({ ...buyer, address: event.target.value })} placeholder="Para calcular el envío" /></label>
              <label>Nota <span className="field-hint">opcional</span><textarea value={buyer.note} onChange={event => setBuyer({ ...buyer, note: event.target.value })} rows={2} placeholder="Color, consulta o preferencia" /></label>
              <button className="primary-button full">Armar mensaje de WhatsApp <ArrowRight size={16} /></button>
            </form> : <div className="checkout-ready"><Check size={26} /><p>Perfecto, ya está todo listo.</p><a className="whatsapp-primary full-link" href={whatsappUrl(orderMessage)} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Abrir WhatsApp</a></div>}
          </div>
        </div>
      )}
      <a className="whatsapp-fab" href={whatsappUrl("Hola, quiero consultar por los relojes de Velska.")} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp"><MessageCircle size={18} /><span>WhatsApp</span></a>
    </div>
  );
}
