import { useState, type FormEvent } from 'react';
import { categorySchema, type CategoryDto } from '@cityfix/shared';
import { ApiError } from '../api/client';
import { useCategories, useCategoryMutations } from '../hooks/queries';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { errorMessage } from '../lib/format';

function validate(name: string): string | null {
  const r = categorySchema.safeParse({ name });
  return r.success ? null : 'El nombre debe tener entre 2 y 60 caracteres.';
}

function friendly(e: unknown) {
  if (e instanceof ApiError && e.status === 409) return e.message || 'Ya existe o tiene reportes asociados.';
  return errorMessage(e);
}

function CategoryRow({ category }: { category: CategoryDto }) {
  const { update, remove } = useCategoryMutations();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const v = validate(name);
    if (v) return setError(v);
    update.mutate({ id: category.id, name: name.trim() }, {
      onSuccess: () => { setEditing(false); setError(null); },
      onError: (err) => setError(friendly(err)),
    });
  };

  const del = () => {
    if (!confirm(`¿Eliminar la categoría "${category.name}"?`)) return;
    remove.mutate(category.id, { onError: (err) => setError(friendly(err)) });
  };

  return (
    <li>
      {editing ? (
        <form onSubmit={save} className="inline-form">
          <input aria-label="Nombre de la categoría" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <button className="btn btn-primary" disabled={update.isPending}>Guardar</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setEditing(false); setName(category.name); setError(null); }}>Cancelar</button>
        </form>
      ) : (
        <div className="inline-form">
          <span className="grow">{category.name}</span>
          <button className="btn" onClick={() => setEditing(true)}>Editar</button>
          <button className="btn btn-danger" onClick={del} disabled={remove.isPending}>Eliminar</button>
        </div>
      )}
      {error && <p className="error small">{error}</p>}
    </li>
  );
}

export function CategoriesPage() {
  useDocumentTitle('Categorías');
  const categories = useCategories();
  const { create } = useCategoryMutations();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    const v = validate(name);
    if (v) return setError(v);
    create.mutate(name.trim(), {
      onSuccess: () => { setName(''); setError(null); },
      onError: (err) => setError(friendly(err)),
    });
  };

  return (
    <>
      <header className="page-header"><h1>Categorías</h1></header>
      <section className="card">
        <form onSubmit={onCreate} className="inline-form">
          <input className="grow" placeholder="Nueva categoría" aria-label="Nueva categoría" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn btn-primary" disabled={create.isPending}>Agregar</button>
        </form>
        {error && <p className="error small">{error}</p>}
        <p className="muted small">Una categoría con reportes no se puede eliminar.</p>
        {categories.isLoading && <p className="muted">Cargando…</p>}
        {categories.isError && <p className="error">No se pudieron cargar las categorías.</p>}
        {categories.data?.length === 0 && <p className="muted">Todavía no hay categorías.</p>}
        <ul className="category-list">
          {categories.data?.map((c) => <CategoryRow key={c.id} category={c} />)}
        </ul>
      </section>
    </>
  );
}
