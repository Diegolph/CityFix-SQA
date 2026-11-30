import { imageUrl } from '../../api/client';
import { STATUS_LABEL, formatDate } from '../../lib/format';
import { ageLabel, type MappedReport } from '../../lib/mapData';

/** Se arma con nodos y textContent: título y nombres vienen del usuario (evita XSS). */
export function buildPopup(r: MappedReport, { staff, onOpen }: { staff: boolean; onOpen: () => void }) {
  const root = document.createElement('div');
  root.className = 'map-popup';
  const add = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    root.appendChild(node);
    return node;
  };

  const src = imageUrl(r.imageUrl);
  if (src) {
    const img = add('img', 'map-popup-img');
    img.src = src;
    img.alt = '';
  }
  add('strong', '', r.title);
  add('span', `badge badge-${r.status.toLowerCase()}`, STATUS_LABEL[r.status]);
  add('span', 'muted small', `${r.category.name} · ${formatDate(r.createdAt)}`);
  if (staff) {
    add('span', 'small', `Responsable: ${r.assignee?.name ?? 'Sin asignar'}`);
    add('span', 'small', `Reportó: ${r.author.name}`);
    add('span', 'small', `Antigüedad: ${ageLabel(r.createdAt)} · ${r.commentsCount} comentarios`);
  }
  const open = add('button', 'btn btn-primary small', 'Ver detalle');
  open.type = 'button';
  open.addEventListener('click', onOpen);
  return root;
}
