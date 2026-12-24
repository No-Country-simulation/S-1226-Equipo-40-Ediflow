/**
 * Purpose: Provide lightweight, strongly-typed internationalization (es/en) without external dependencies.
 * Inputs: Locale code ('es' | 'en').
 * Outputs: Typed dictionary object containing all UI strings for the selected locale.
 */

export type Locale = 'es' | 'en';

export const DEFAULT_LOCALE: Locale = 'es';

export interface Dictionary {
  common: {
    appName: string;
    appTagline: string;
    back: string;
    save: string;
    cancel: string;
    languageLabel: string;
    comingSoon: string;
  };
  nav: {
    selectProperty: string;
    settings: string;
    locations: string;
    contacts: string;
    userRoles: string;
  };
  home: {
    title: string;
    subtitle: string;
    openApp: string;
    demoNote: string;
  };
  selectProperty: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDescription: string;
    quickLinksTitle: string;
  };
}

const es: Dictionary = {
  common: {
    appName: 'Ediflow',
    appTagline: 'Gestión centralizada de edificios y condominios',
    back: 'Volver',
    save: 'Guardar cambios',
    cancel: 'Cancelar',
    languageLabel: 'Idioma',
    comingSoon: 'Próximamente',
  },
  nav: {
    selectProperty: 'Seleccionar propiedad',
    settings: 'Configuración',
    locations: 'Unidades y áreas',
    contacts: 'Contactos',
    userRoles: 'Accesos y roles',
  },
  home: {
    title: 'Administra tu edificio en un solo lugar',
    subtitle:
      'Centraliza residentes, accesos, entregas, reservas, mudanzas, incidencias y solicitudes con trazabilidad completa.',
    openApp: 'Ir a mis propiedades',
    demoNote: 'Vista previa de la base visual del proyecto.',
  },
  selectProperty: {
    title: 'Seleccionar propiedad y unidad',
    subtitle:
      'Elige el edificio o condominio y, si corresponde, la unidad privada para ver su información y actividad.',
    emptyTitle: 'Sin propiedades conectadas aún',
    emptyDescription:
      'Cuando la base de datos esté disponible, aquí verás únicamente las propiedades y unidades autorizadas para tu cuenta.',
    quickLinksTitle: 'Explorar secciones de la propiedad',
  },
};

const en: Dictionary = {
  common: {
    appName: 'Ediflow',
    appTagline: 'Centralized building and condominium management',
    back: 'Back',
    save: 'Save changes',
    cancel: 'Cancel',
    languageLabel: 'Language',
    comingSoon: 'Coming soon',
  },
  nav: {
    selectProperty: 'Select property',
    settings: 'Settings',
    locations: 'Units & areas',
    contacts: 'Contacts',
    userRoles: 'Access & roles',
  },
  home: {
    title: 'Manage your building in one place',
    subtitle:
      'Centralize residents, entries, deliveries, reservations, moves, incidents, and requests with full traceability.',
    openApp: 'Go to my properties',
    demoNote: 'Preview of the project visual foundation.',
  },
  selectProperty: {
    title: 'Select property and unit',
    subtitle:
      'Choose a building or condominium and, when applicable, a private unit to view its information and activity.',
    emptyTitle: 'No properties connected yet',
    emptyDescription:
      'Once the database is available, only the properties and units authorized for your account will appear here.',
    quickLinksTitle: 'Explore property sections',
  },
};

const dictionaries: Record<Locale, Dictionary> = { es, en };

/**
 * Returns the UI dictionary for the given locale, falling back to DEFAULT_LOCALE.
 *
 * @param locale - Optional locale identifier ('es' or 'en').
 * @returns The typed Dictionary matching the locale.
 */
export function getDictionary(locale?: string): Dictionary {
  if (locale === 'en') {
    return dictionaries.en;
  }
  return dictionaries.es;
}
