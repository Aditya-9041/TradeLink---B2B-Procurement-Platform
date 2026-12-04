import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  Filter,
  CheckCircle,
  Package,
  PlusCircle,
  RotateCcw,
  ShoppingBag,
  ExternalLink
} from 'lucide-react';

export default function Marketplace() {
  const {
    currentUser,
    role,
    navigate,
    addToCart,
    showToast,
    refreshTrigger,
    marketplaceFilter,
    setMarketplaceFilter
  } = useApp();

  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState(marketplaceFilter?.keyword || '');
  const [category, setCategory] = useState(marketplaceFilter?.category || 'All categories');
  const [maxPrice, setMaxPrice] = useState(2000);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');

  const isSeller = (currentUser?.role || role) === 'seller';

  useEffect(() => {
    if (marketplaceFilter) {
      if (marketplaceFilter.keyword !== undefined) setKeyword(marketplaceFilter.keyword);
      if (marketplaceFilter.category !== undefined) setCategory(marketplaceFilter.category);
    }
  }, [marketplaceFilter]);

  useEffect(() => {
    loadMaterials();
  }, [refreshTrigger]);

  const loadMaterials = async () => {
    setLoading(true);
    try {
      // Request strictly Published catalog items for the public storefront
      const data = await api.getMaterials({ status: 'Published' });
      setMaterials(data);
      const highest = Math.max(1000, ...data.map((m) => Number(m.price) || 0));
      const roundedMax = Math.ceil(highest / 100) * 100;
      setMaxPrice(roundedMax);
    } catch (err) {
      showToast('Error loading materials: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const catalogMaxPrice = Math.max(1000, Math.ceil(Math.max(0, ...materials.map((m) => Number(m.price) || 0)) / 100) * 100);

  const handleClearFilters = () => {
    setKeyword('');
    setCategory('All categories');
    setMaxPrice(catalogMaxPrice);
    setVerifiedOnly(false);
    setInStockOnly(false);
    setSortBy('relevance');
    setMarketplaceFilter({ keyword: '', category: 'All categories' });
    showToast('Filters cleared', 'info');
  };

  const filteredMaterials = materials
    .filter((m) => {
      if (m.status !== 'Published') return false;
      if (category !== 'All categories' && m.category.toLowerCase() !== category.toLowerCase()) return false;
      if (Number(m.price) > maxPrice) return false;
      if (verifiedOnly && !m.sellerVerified) return false;
      if (inStockOnly && Number(m.stock) <= 0) return false;
      if (keyword) {
        const q = keyword.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.sellerName.toLowerCase().includes(q) ||
          m.sku.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return 0;
    });

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">Marketplace / Verified Catalog</div>
          <h1 className="page-title">Raw-Material Marketplace</h1>
          <p className="page-subtitle">
            Only Admin-approved, compliance-cleared industrial materials are listed for direct procurement.
          </p>
        </div>
        {!isSeller && (
          <button className="btn btn-primary" onClick={() => navigate('create-rfq')}>
            <PlusCircle size={16} /> ＋ Create RFQ
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '270px 1fr', gap: '24px' }}>
        {/* FILTERS SIDEBAR */}
        <aside className="card card-pad" style={{ height: 'fit-content', position: 'sticky', top: '96px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={16} color="var(--primary-blue)" /> Filters
            </h3>
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleClearFilters}
              style={{ padding: '4px 8px', fontSize: '11.5px', color: 'var(--primary-blue)' }}
            >
              <RotateCcw size={12} /> Clear
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Search Keyword</label>
            <input
              type="text"
              className="form-control"
              placeholder="Material, SKU, supplier..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="All categories">All categories</option>
              <option value="Polymers">Polymers & Resins</option>
              <option value="Metals">Metals & Alloys</option>
              <option value="Chemicals">Industrial Chemicals</option>
              <option value="Construction">Construction Materials</option>
              <option value="Textiles">Textiles & Fibers</option>
            </select>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label className="form-label" style={{ margin: 0 }}>Max Price</label>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary-blue)' }}>
                ₹{maxPrice.toLocaleString('en-IN')}/unit
              </span>
            </div>
            <input
              type="range"
              min="20"
              max={catalogMaxPrice}
              step="10"
              value={Math.min(maxPrice, catalogMaxPrice)}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              style={{ width: '100%', cursor: 'pointer' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
              />
              <span>KYC verified suppliers only</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              <span>In stock only</span>
            </label>
          </div>
        </aside>

        {/* RESULTS SECTION */}
        <section>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              background: 'white',
              padding: '12px 18px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)'
            }}
          >
            <div style={{ fontSize: '13.5px', color: 'var(--text-muted)' }}>
              Showing <b>{filteredMaterials.length}</b> published material listings
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Sort by:</span>
              <select
                className="form-control"
                style={{ width: 'auto', padding: '6px 12px', fontSize: '13px' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="relevance">Relevance</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
              Querying published materials from PostgreSQL...
            </div>
          ) : filteredMaterials.length === 0 ? (
            <div className="card card-pad" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <Package size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <h3>No matching materials found</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
                Try adjusting your search criteria or price range.
              </p>
              <button className="btn btn-outline-primary btn-sm" style={{ marginTop: '16px' }} onClick={handleClearFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="materials-grid">
              {filteredMaterials.map((mat) => {
                const outOfStock = Number(mat.stock) <= 0;
                return (
                  <article key={mat.id} className="material-card">
                    <div className="material-card-head">
                      <div className="material-symbol">{mat.symbol || '◈'}</div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <span className="badge badge-blue">{mat.category}</span>
                        {outOfStock && <span className="badge badge-rose">Out of Stock</span>}
                      </div>
                    </div>

                    <div className="material-card-body">
                      <h3 className="material-title">{mat.title}</h3>
                      <div className="material-seller">
                        <span>{mat.sellerName}</span>
                        {mat.sellerVerified && (
                          <span style={{ color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '11px', fontWeight: 700 }}>
                            <CheckCircle size={12} /> Verified
                          </span>
                        )}
                      </div>

                      <div className="material-price-box">
                        <div>
                          <span className="material-price-amount">₹{mat.price}</span>
                          <span className="material-price-unit">/{mat.unit}</span>
                        </div>
                        <span style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 700 }}>
                          ★ {mat.rating}
                        </span>
                      </div>

                      <div className="material-meta-row">
                        <div>
                          MOQ
                          <strong>{mat.moq.toLocaleString()} {mat.unit}</strong>
                        </div>
                        <div>
                          Available Stock
                          <strong>{mat.stock.toLocaleString()} {mat.unit}</strong>
                        </div>
                      </div>

                      <div className="material-card-actions">
                        <button
                          className="btn btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => navigate('material-detail', { materialId: mat.id })}
                        >
                          <ExternalLink size={13} /> View Specs
                        </button>
                        {!isSeller && (
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            disabled={outOfStock}
                            onClick={() => addToCart(mat, mat.moq)}
                          >
                            <ShoppingBag size={13} /> {outOfStock ? 'Sold Out' : 'Add to Cart'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
