// Contratos de la API: los mismos DTOs que usan backend y web. Solo tipos (`import type`),
// así que no entran en el bundle y no hace falta configurar Metro para leer fuera de mobile/.
import type { CategoryDto, CommentDto, ReportDto, StatusHistoryDto, UserDto } from '../../shared/src';

export type {
  MunicipalitiesDto, MunicipalityFeature, Paginated, ReportsByCategoryDto, ReportsByStatusDto, ReportStatus, Role,
} from '../../shared/src';

export type User = UserDto;
export type Category = CategoryDto;
export type Report = ReportDto;
export type Comment = CommentDto;
export type StatusHistory = StatusHistoryDto;
export type MapReport = ReportDto & { latitude: number; longitude: number };
