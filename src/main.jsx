
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [productLoading, setProductLoading] = useState(true);

  // Cargar cuenta de Discord
  useEffect(() => {
    fetch('/api/me')
      .then(response => response.json())
      .then(data => {
        setUser(data.user);
        setIsAdmin(data.isAdmin);
      })
      .catch(error => {
        console.error('Error cargando cuenta:', error);
      })
      .finally(() => setLoading(false));
  }, []);

  // Cargar productos de la base de datos
  useEffect(() => {
    fetch('/api/products')
      .then(response => response.json())
      .then(data => setProducts(data.products || []))
      .catch(error => console.error('Error cargando productos:', error))
      .finally(() => setProductLoading(false));
  }, []);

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
