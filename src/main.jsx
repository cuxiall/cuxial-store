
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [productLoading, setProductLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Cargar cuenta de Discord
  useEffect(() => {
    fetch('/api/me')
      .then(response => response.json())
      .then(data => {
        setUser(data.user);
        setIsAdmin(data.isAdmin);
      })
      .catch(error => console.error('Error cargando cuenta:', error))
      .finally(() => setLoading(false));
  }, []);

  // Cargar productos
  async function loadProducts() {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error cargando productos:', error);
    } finally {
      setProductLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // Guardar o actualizar producto
  async function saveProduct(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('price', price);

      if (image) {
        formData.append('image', image);
      }

      const response = await fetch(
        editingId
          ? `/api/admin/products/${editingId}`
          : '/api/admin/products',
        {
          method: editingId ? 'PUT' : 'POST',
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo guardar el producto');
      }

      await loadProducts();
      resetForm();

      alert('¡Producto guardado correctamente!');
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  // Preparar edición
  function editProduct(product) {
    setName(product.name);
    setDescription(product.description);
    setPrice(product.price);
    setEditingId(product.id);
    setImage(null);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Limpiar formulario
  function resetForm() {
    setName('');
    setDescription('');
    setPrice('');
    setImage(null);
    setEditingId(null);
  }

  // Eliminar producto
  async function deleteProduct(id) {
    if (!window.confirm('¿Seguro que quieres eliminar este script?')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('No se pudo eliminar el producto');
      }

      await loadProducts();
      alert('Producto eliminado correctamente');
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <div>
      <header className="navbar">
        <h2>CUXIAL <span>STORE</span></h2>

        <nav>
          <a href="#inicio">Inicio</a>
          <a href="#tienda">Tienda</a>
          <a href="https://discord.gg/HuxSKXPc4">Discord</a>

          {loading ? (
            <span>Cargando...</span>
          ) : user ? (
            <div className="login">
              <img
                src={
                  user.avatar
                    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
                    : 'https://cdn.discordapp.com/embed/avatars/0.png'
                }
                alt="Avatar"
                width="32"
                style={{ borderRadius: '50%', verticalAlign: 'middle' }}
              />
              <span>{user.global_name || user.username}</span>
              {isAdmin && <span> 👑 ADMIN</span>}
            </div>
          ) : (
            <a className="login" href="/auth/discord">
              Iniciar sesión
            </a>
          )}
        </nav>
      </header>

      <main>
        {isAdmin && (
          <section className="store" id="admin">
            <p className="tag">ZONA PRIVADA</p>
            <h2>PANEL DE <span>ADMINISTRADOR</span></h2>

            <form onSubmit={saveProduct}>
              <input
                type="text"
                placeholder="Nombre del script"
                value={name}
                onChange={event => setName(event.target.value)}
                required
              />

              <textarea
                placeholder="Descripción del script"
                value={description}
                onChange={event => setDescription(event.target.value)}
                required
              />

              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Precio"
                value={price}
                onChange={event => setPrice(event.target.value)}
                required
              />

              <input
                type="file"
                accept="image/*"
                onChange={event => setImage(event.target.files[0] || null)}
              />

              <button type="submit" disabled={saving}>
                {saving
                  ? 'GUARDANDO...'
                  : editingId
                    ? 'ACTUALIZAR SCRIPT'
                    : 'AGREGAR SCRIPT'}
              </button>

              {editingId && (
                <button type="button" onClick={resetForm}>
                  CANCELAR EDICIÓN
                </button>
              )}
            </form>
          </section>
        )}

        <section className="hero" id="inicio">
          <p className="tag">LA TIENDA DEFINITIVA DE MTA:SA</p>

          <h1>
            ELEVA TU SERVIDOR<br />
            <span>AL SIGUIENTE NIVEL.</span>
          </h1>

          <p className="description">
            Scripts exclusivos para transformar tu servidor MTA:SA.
            Calidad, rendimiento y estilo en un solo lugar.
          </p>

          <a className="buy" href="#tienda">
            EXPLORAR TIENDA
          </a>
        </section>

        <section className="store" id="tienda">
          <p className="tag">CATÁLOGO EXCLUSIVO</p>
          <h2>NUESTROS <span>SCRIPTS</span></h2>

          <div className="products">
            {productLoading ? (
              <p>Cargando productos...</p>
            ) : products.length === 0 ? (
              <p>Próximamente nuevos scripts.</p>
            ) : (
              products.map(product => (
                <article className="product" key={product.id}>
                  {product.image ? (
                    <img src={product.image} alt={product.name} />
                  ) : (
                    <div className="product-icon">⚙️</div>
                  )}

                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <span className="price">${product.price}</span>

                  <a href="https://discord.gg/HuxSKXPc4">
                    CONSULTAR
                  </a>

                  {isAdmin && (
                    <div>
                      <button
                        type="button"
                        onClick={() => editProduct(product)}
                      >
                        EDITAR
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteProduct(product.id)}
                      >
                        ELIMINAR
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      <footer>
        © 2026 CUXIAL STORE · Todos los derechos reservados.
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);

