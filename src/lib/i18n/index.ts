/**
 * Purpose: Provide lightweight, strongly-typed internationalization (es/en) without external dependencies.
 * Inputs: Locale code ('es' | 'en').
 * Outputs: Typed dictionary object containing all UI strings for the selected locale.
 */

export type Locale = 'es' | 'en';

export const DEFAULT_LOCALE: Locale = 'es';
export const LOCALE_COOKIE_NAME = 'ediflow-locale';

export interface Dictionary {
  common: {
    appName: string;
    appTagline: string;
    back: string;
    save: string;
    cancel: string;
    languageLabel: string;
    comingSoon: string;
    signIn: string;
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
    seeBenefits: string;
    featuresTitle: string;
    featuresSubtitle: string;
    features: {
      centralized: { title: string; description: string };
      traceability: { title: string; description: string };
      access: { title: string; description: string };
      reservations: { title: string; description: string };
    };
    heroAlt: string;
    demoNote: string;
  };
  selectProperty: {
    title: string;
    subtitle: string;
    loading: string;
    errorTitle: string;
    errorDescription: string;
    emptyTitle: string;
    emptyDescription: string;
    quickLinksTitle: string;
  };
  login: {
    title: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    submit: string;
    submitting: string;
    invalidCredentials: string;
    genericError: string;
    backHome: string;
  };
  labels: {
    roles: Record<string, string>;
    userRoleStatuses: Record<string, string>;
    contactTypes: Record<string, string>;
    optionCategories: Record<string, string>;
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
    signIn: 'Iniciar sesión',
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
    seeBenefits: 'Ver beneficios',
    featuresTitle: 'Diseñado para la operación diaria',
    featuresSubtitle:
      'Cada acción queda registrada por unidad y edificio para que administración, portería y residentes trabajen con la misma información.',
    features: {
      centralized: {
        title: 'Información centralizada',
        description:
          'Consulta residentes, contactos, accesos e incidentes de cada unidad en una sola ficha ordenada.',
      },
      traceability: {
        title: 'Trazabilidad',
        description:
          'Historial cronológico de cada ingreso, entrega, reserva, mudanza o solicitud con fecha y responsable.',
      },
      access: {
        title: 'Control de ingresos',
        description:
          'Autorización ágil de visitantes, códigos QR temporales, deliveries y correspondencia desde portería.',
      },
      reservations: {
        title: 'Reservas sin cruces',
        description:
          'Agenda clara de espacios comunes y ventanas de mudanza con validación automática de disponibilidad.',
      },
    },
    heroAlt: 'Lobby moderno de edificio residencial',
    demoNote: 'Vista previa de la base visual del proyecto.',
  },
  selectProperty: {
    title: 'Seleccionar propiedad y unidad',
    subtitle:
      'Elige el edificio o condominio y, si corresponde, la unidad privada para ver su información y actividad.',
    loading: 'Cargando propiedades...',
    errorTitle: 'No se pudieron cargar las propiedades',
    errorDescription:
      'Verifica tu conexión con Supabase y las políticas RLS de tu usuario.',
    emptyTitle: 'Sin propiedades conectadas aún',
    emptyDescription:
      'Tu usuario aún no tiene propiedades activas asignadas en user_role.',
    quickLinksTitle: 'Explorar secciones de la propiedad',
  },
  login: {
    title: 'Iniciar sesión',
    subtitle: 'Ingresa con tu correo y contraseña para acceder a tus propiedades.',
    emailLabel: 'Correo electrónico',
    emailPlaceholder: 'usuario@ediflow.com',
    passwordLabel: 'Contraseña',
    submit: 'Iniciar sesión',
    submitting: 'Ingresando...',
    invalidCredentials: 'Correo o contraseña incorrectos.',
    genericError: 'No se pudo iniciar sesión. Intenta nuevamente.',
    backHome: 'Volver al inicio',
  },
  labels: {
    roles: {
      manager: 'Administrador',
      staff: 'Personal',
      owner: 'Propietario',
      tenant: 'Inquilino',
      resident: 'Residente',
      guest: 'Invitado',
      provider: 'Proveedor',
    },
    userRoleStatuses: {
      pending: 'Pendiente',
      active: 'Activo',
      suspended: 'Suspendido',
      revoked: 'Revocado',
    },
    contactTypes: {
      person: 'Persona',
      company: 'Empresa',
    },
    optionCategories: {
      service: 'Servicio',
      doc_type: 'Tipo de documento',
    },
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
    signIn: 'Sign in',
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
    seeBenefits: 'See benefits',
    featuresTitle: 'Built for daily operations',
    featuresSubtitle:
      'Every action is recorded by unit and building so management, front desk, and residents share the same information.',
    features: {
      centralized: {
        title: 'Centralized information',
        description:
          'View residents, contacts, grants, and incidents for each unit in a single organized record.',
      },
      traceability: {
        title: 'Traceability',
        description:
          'Chronological history of every entry, delivery, reservation, move, or request with date and actor.',
      },
      access: {
        title: 'Entry control',
        description:
          'Streamlined visitor authorization, temporary QR codes, deliveries, and mail from the front desk.',
      },
      reservations: {
        title: 'Conflict-free reservations',
        description:
          'Clear schedule for common areas and move windows with automatic availability checks.',
      },
    },
    heroAlt: 'Modern residential building lobby',
    demoNote: 'Preview of the project visual foundation.',
  },
  selectProperty: {
    title: 'Select property and unit',
    subtitle:
      'Choose a building or condominium and, when applicable, a private unit to view its information and activity.',
    loading: 'Loading properties...',
    errorTitle: 'Could not load properties',
    errorDescription:
      'Check your Supabase connection and your user RLS policies.',
    emptyTitle: 'No properties connected yet',
    emptyDescription:
      'Your user does not have active properties assigned in user_role yet.',
    quickLinksTitle: 'Explore property sections',
  },
  login: {
    title: 'Sign in',
    subtitle: 'Enter your email and password to access your properties.',
    emailLabel: 'Email',
    emailPlaceholder: 'user@ediflow.com',
    passwordLabel: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in...',
    invalidCredentials: 'Incorrect email or password.',
    genericError: 'Could not sign in. Please try again.',
    backHome: 'Back to home',
  },
  labels: {
    roles: {
      manager: 'Manager',
      staff: 'Staff',
      owner: 'Owner',
      tenant: 'Tenant',
      resident: 'Resident',
      guest: 'Guest',
      provider: 'Provider',
    },
    userRoleStatuses: {
      pending: 'Pending',
      active: 'Active',
      suspended: 'Suspended',
      revoked: 'Revoked',
    },
    contactTypes: {
      person: 'Person',
      company: 'Company',
    },
    optionCategories: {
      service: 'Service',
      doc_type: 'Document type',
    },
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
