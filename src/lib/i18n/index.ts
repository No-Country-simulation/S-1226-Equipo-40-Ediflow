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
    signOut: string;
    signingOut: string;
    active: string;
    inactive: string;
    saving: string;
    saveShort: string;
    yes: string;
    no: string;
    activate: string;
    deactivate: string;
    actions: string;
    searchPlaceholder: string;
  };
  nav: {
    propertiesBack: string;
    selectProperty: string;
    settings: string;
    locations: string;
    contacts: string;
    userRoles: string;
    guests: string;
    entries: string;
    requests: string;
  };
  settings: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    propertyDataTitle: string;
    parametersTitle: string;
    parametersEmpty: string;
    catalogsTitle: string;
    catalogsCardTitle: string;
    catalogsDescription: string;
    catalogsEmpty: string;
    manageButton: string;
    category: string;
    code: string;
    name: string;
    status: string;
    editPropertyButton: string;
    addOptionButton: string;
    configLabels: Record<string, { label: string; description: string }>;
  };
  locations: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    locationsTitle: string;
    locationsEmpty: string;
    unitsTitle: string;
    unitsEmpty: string;
    areasTitle: string;
    areasEmpty: string;
  };
  contacts: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    directoryTitle: string;
    directoryEmpty: string;
    relationshipsTitle: string;
    relationshipsEmpty: string;
    code: string;
    name: string;
    type: string;
    roles: string;
    status: string;
    contact: string;
    role: string;
    scope: string;
    propertyScope: string;
    validity: string;
    inEffect: string;
    closed: string;
  };
  userRoles: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    empty: string;
    contact: string;
    role: string;
    unit: string;
    entireProperty: string;
    status: string;
    auth: string;
    linked: string;
    pending: string;
  };
  forms: {
    property: { code: string; name: string; address: string; submit: string };
    config: { save: string };
    configOption: { category: string; code: string; name: string; submit: string; adding: string };
    location: { codePlaceholder: string; namePlaceholder: string; noParent: string; submit: string };
    space: {
      unitCodePlaceholder: string;
      unitNamePlaceholder: string;
      unitSubmit: string;
      areaCodePlaceholder: string;
      areaNamePlaceholder: string;
      areaSubmit: string;
      noLocation: string;
    };
    contact: {
      heading: string;
      codePlaceholder: string;
      firstNamePlaceholder: string;
      displayNamePlaceholder: string;
      lastNamePlaceholder: string;
      docNumPlaceholder: string;
      phonePlaceholder: string;
      emailPlaceholder: string;
      person: string;
      company: string;
      submit: string;
    };
    relationship: {
      heading: string;
      contactPlaceholder: string;
      unitPlaceholder: string;
      propertyLevel: string;
      submit: string;
      end: string;
    };
    grantAccess: {
      heading: string;
      contactPlaceholder: string;
      unitPlaceholder: string;
      entireProperty: string;
      submit: string;
    };
    userRoleActions: {
      final: string;
      activate: string;
      suspend: string;
      restore: string;
      revoke: string;
    };
  };
  sidebar: {
    dashboard: string;
    switchProperty: string;
    expand: string;
    collapse: string;
    openMenu: string;
    closeMenu: string;
    groups: {
      structure: string;
      people: string;
    };
  };
  dashboard: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    unitsLabel: string;
    contactsLabel: string;
    activeUsersLabel: string;
    pendingRequestsLabel: string;
    recentActivityTitle: string;
    recentActivityEmpty: string;
    quickLinksTitle: string;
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
    overview: string;
    edit: string;
    createButton: string;
    createTitle: string;
    createSubmit: string;
    createSuccess: string;
    editTitle: string;
    editSubmit: string;
    editSuccess: string;
    imageLabel: string;
    imageHint: string;
    assignButton: string;
    assignTitle: string;
    assignFullName: string;
    assignEmail: string;
    assignSubmit: string;
    assignSuccess: string;
    assignExistingMode: string;
    assignNewMode: string;
    assignSelectContact: string;
    assignSelectPlaceholder: string;
    assignNoContacts: string;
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
  guests: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    empty: string;
    newPassButton: string;
    cancelPassButton: string;
    cancelledSuccess: string;
    guestColumn: string;
    unitColumn: string;
    typeColumn: string;
    validityColumn: string;
    statusColumn: string;
    maxGuestsColumn: string;
    detailTitle: string;
    qrLabel: string;
    downloadQr: string;
    shareQr: string;
    copyCode: string;
    codeCopied: string;
    shareText: string;
    registeredByLabel: string;
    companionsLabel: string;
    passTypes: Record<string, string>;
    statuses: Record<string, string>;
    form: {
      heading: string;
      unitLabel: string;
      firstNameLabel: string;
      docNumLabel: string;
      passTypeLabel: string;
      maxGuestsLabel: string;
      companionsLabel: string;
      validFromLabel: string;
      validToLabel: string;
      physicalDescHeading: string;
      showPhysicalDesc: string;
      hidePhysicalDesc: string;
      companionPlaceholder: string;
      addCompanion: string;
      removeCompanion: string;
      companionsLockedHint: string;
      genderLabel: string;
      ageRangeLabel: string;
      heightRangeLabel: string;
      buildLabel: string;
      genders: Record<string, string>;
      ageRanges: Record<string, string>;
      heightRanges: Record<string, string>;
      builds: Record<string, string>;
      submit: string;
    };
  };
  requests: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    visibleTitle: string;
    empty: string;
    generalTitle: string;
    generalEmpty: string;
  };
  entries: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    empty: string;
    scanTitle: string;
    scanSubtitle: string;
    manualEntryButton: string;
    guestColumn: string;
    unitColumn: string;
    typeColumn: string;
    inAtColumn: string;
    outAtColumn: string;
    approverColumn: string;
    recorderColumn: string;
    noteColumn: string;
    insideStatus: string;
    checkOutButton: string;
    checkingOut: string;
    entryTypes: Record<string, string>;
    manualForm: {
      heading: string;
      unitLabel: string;
      guestLabel: string;
      docNumLabel: string;
      docNumPlaceholder: string;
      approverLabel: string;
      inAtLabel: string;
      noteLabel: string;
      notePlaceholder: string;
      submit: string;
      submitting: string;
      error: string;
    };
    scanner: {
      startCamera: string;
      stopCamera: string;
      cameraError: string;
      manualLabel: string;
      manualPlaceholder: string;
      validateButton: string;
      validating: string;
      scanAnother: string;
      allowedTitle: string;
      deniedTitle: string;
      guestLabel: string;
      unitLabel: string;
      typeLabel: string;
      statusLabel: string;
      validityLabel: string;
      docNumLabel: string;
      docNumPlaceholder: string;
      noteLabel: string;
      notePlaceholder: string;
      confirmEntry: string;
      confirming: string;
      entryRecorded: string;
      recordError: string;
      reasons: Record<string, string>;
    };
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
    signOut: 'Cerrar sesión',
    signingOut: 'Saliendo...',
    active: 'Activo',
    inactive: 'Inactivo',
    saving: 'Guardando...',
    saveShort: 'Guardar',
    yes: 'Sí',
    no: 'No',
    activate: 'Activar',
    deactivate: 'Desactivar',
    actions: 'Acción',
    searchPlaceholder: 'Buscar...',
  },
  nav: {
    propertiesBack: '← Propiedades',
    selectProperty: 'Seleccionar propiedad',
    settings: 'Configuración',
    locations: 'Unidades y áreas',
    contacts: 'Contactos',
    userRoles: 'Accesos y roles',
    guests: 'Invitados',
    entries: 'Ingresos',
    requests: 'Solicitudes',
  },
  settings: {
    title: 'Configuración',
    subtitle: 'Parámetros generales y catálogos editables de la propiedad.',
    loading: 'Cargando configuración...',
    loadError: 'No se pudo cargar la configuración.',
    propertyDataTitle: 'Datos de la propiedad',
    parametersTitle: 'Parámetros de la propiedad',
    parametersEmpty: 'Sin parámetros configurados.',
    catalogsTitle: 'Catálogos',
    catalogsCardTitle: 'Opciones editables',
    catalogsDescription: 'Listas desplegables editables de la propiedad (tipos de documento, servicios, etc.).',
    catalogsEmpty: 'Sin opciones registradas.',
    manageButton: 'Administrar',
    category: 'Categoría',
    code: 'Código',
    name: 'Nombre',
    status: 'Estado',
    editPropertyButton: 'Editar propiedad',
    addOptionButton: '+ Nueva opción',
    configLabels: {
      unit_user_cap: {
        label: 'Límite de usuarios por unidad',
        description: 'Cantidad máxima de accesos activos permitidos en una misma unidad.',
      },
      owner_use_rented: {
        label: 'Uso del propietario en unidad alquilada',
        description: 'Permite al propietario usar áreas comunes e invitar mientras la unidad está alquilada.',
      },
    },
  },
  locations: {
    title: 'Estructura física',
    subtitle: 'Ubicaciones, unidades privadas y áreas comunes registradas en la propiedad.',
    loading: 'Cargando estructura...',
    loadError: 'No se pudo cargar la estructura física.',
    locationsTitle: 'Ubicaciones',
    locationsEmpty: 'Sin ubicaciones.',
    unitsTitle: 'Unidades privadas',
    unitsEmpty: 'Sin unidades.',
    areasTitle: 'Áreas comunes',
    areasEmpty: 'Sin áreas comunes.',
  },
  contacts: {
    title: 'Contactos',
    subtitle: 'Directorio de personas y empresas vinculadas a la propiedad.',
    loading: 'Cargando contactos...',
    loadError: 'No se pudieron cargar los contactos.',
    directoryTitle: 'Directorio',
    directoryEmpty: 'Sin contactos registrados.',
    relationshipsTitle: 'Vínculos',
    relationshipsEmpty: 'Sin vínculos registrados.',
    code: 'Código',
    name: 'Nombre',
    type: 'Tipo',
    roles: 'Roles',
    status: 'Estado',
    contact: 'Contacto',
    role: 'Rol',
    scope: 'Ámbito',
    propertyScope: 'Propiedad',
    validity: 'Vigencia',
    inEffect: 'vigente',
    closed: 'Cerrado',
  },
  userRoles: {
    title: 'Roles y Accesos',
    subtitle: 'Permisos de acceso al sistema vinculados a contactos y unidades.',
    loading: 'Cargando roles...',
    loadError: 'No se pudieron cargar los roles.',
    empty: 'Sin roles registrados.',
    contact: 'Contacto',
    role: 'Rol',
    unit: 'Unidad',
    entireProperty: 'Toda la propiedad',
    status: 'Estado',
    auth: 'Autorización',
    linked: 'Vinculado',
    pending: 'Pendiente',
  },
  forms: {
    property: { code: 'Código', name: 'Nombre', address: 'Dirección', submit: 'Guardar propiedad' },
    config: { save: 'Guardar' },
    configOption: {
      category: 'Categoría',
      code: 'Código',
      name: 'Nombre',
      submit: 'Agregar opción',
      adding: 'Agregando...',
    },
    location: {
      codePlaceholder: 'Código (T1)',
      namePlaceholder: 'Nombre (Torre 1)',
      noParent: 'Sin ubicación padre',
      submit: 'Agregar ubicación',
    },
    space: {
      unitCodePlaceholder: 'Código (502)',
      unitNamePlaceholder: 'Nombre (Apt 502)',
      unitSubmit: 'Agregar unidad',
      areaCodePlaceholder: 'Código (BBQ)',
      areaNamePlaceholder: 'Nombre (Quincho)',
      areaSubmit: 'Agregar área común',
      noLocation: 'Sin ubicación',
    },
    contact: {
      heading: 'Registrar contacto',
      codePlaceholder: 'Código (C-01)',
      firstNamePlaceholder: 'Nombre',
      displayNamePlaceholder: 'Nombre visible',
      lastNamePlaceholder: 'Apellido (opcional)',
      docNumPlaceholder: 'Documento (opcional)',
      phonePlaceholder: 'Teléfono (opcional)',
      emailPlaceholder: 'Email (opcional)',
      person: 'Persona',
      company: 'Empresa',
      submit: 'Registrar',
    },
    relationship: {
      heading: 'Crear vínculo',
      contactPlaceholder: 'Contacto...',
      unitPlaceholder: 'Unidad...',
      propertyLevel: 'A nivel de propiedad',
      submit: 'Iniciar vínculo',
      end: 'Finalizar',
    },
    grantAccess: {
      heading: 'Otorgar acceso',
      contactPlaceholder: 'Contacto...',
      unitPlaceholder: 'Unidad...',
      entireProperty: 'Toda la propiedad',
      submit: 'Otorgar acceso',
    },
    userRoleActions: {
      final: 'Final',
      activate: 'Activar',
      suspend: 'Suspender',
      restore: 'Restaurar',
      revoke: 'Revocar',
    },
  },
  sidebar: {
    dashboard: 'Inicio',
    switchProperty: 'Cambiar propiedad',
    expand: 'Expandir menú',
    collapse: 'Contraer menú',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    groups: {
      structure: 'Estructura',
      people: 'Personas',
    },
  },
  dashboard: {
    title: 'Resumen',
    subtitle: 'Vista general de la propiedad y actividad reciente.',
    loading: 'Cargando resumen...',
    loadError: 'No se pudo cargar el resumen de la propiedad.',
    unitsLabel: 'Unidades activas',
    contactsLabel: 'Contactos activos',
    activeUsersLabel: 'Accesos activos',
    pendingRequestsLabel: 'Solicitudes pendientes',
    recentActivityTitle: 'Actividad reciente',
    recentActivityEmpty: 'Sin eventos registrados aún.',
    quickLinksTitle: 'Secciones',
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
    title: 'Seleccionar propiedad',
    subtitle:
      'Elige el edificio o condominio para ver su información y actividad.',
    loading: 'Cargando propiedades...',
    errorTitle: 'No se pudieron cargar las propiedades',
    errorDescription:
      'Verifica tu conexión con Supabase y las políticas RLS de tu usuario.',
    emptyTitle: 'Sin propiedades conectadas aún',
    emptyDescription:
      'Tu usuario aún no tiene propiedades activas asignadas en user_role.',
    quickLinksTitle: 'Explorar secciones de la propiedad',
    overview: 'Resumen',
    edit: 'Editar',
    createButton: 'Crear propiedad',
    createTitle: 'Nueva propiedad',
    createSubmit: 'Crear',
    createSuccess: 'Propiedad creada.',
    editTitle: 'Editar propiedad',
    editSubmit: 'Guardar cambios',
    editSuccess: 'Propiedad actualizada.',
    imageLabel: 'Imagen del edificio (opcional)',
    imageHint: 'PNG, JPG o WEBP. Si no subes una imagen se mostrará el placeholder.',
    assignButton: 'Asignar',
    assignTitle: 'Asignar manager',
    assignFullName: 'Nombre completo',
    assignEmail: 'Correo electrónico',
    assignSubmit: 'Asignar manager',
    assignSuccess: 'Manager asignado (pendiente de activación).',
    assignExistingMode: 'Manager existente',
    assignNewMode: 'Nuevo manager',
    assignSelectContact: 'Seleccionar manager',
    assignSelectPlaceholder: 'Elige un manager...',
    assignNoContacts: 'Aún no hay managers registrados.',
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
  guests: {
    title: 'Invitados y Pases',
    subtitle: 'Registro de invitados y pases de visita con código QR por unidad.',
    loading: 'Cargando invitados...',
    loadError: 'No se pudieron cargar los invitados.',
    empty: 'Sin pases de visita registrados.',
    newPassButton: 'Nuevo pase',
    cancelPassButton: 'Cancelar pase',
    cancelledSuccess: 'Pase cancelado correctamente.',
    guestColumn: 'Invitado',
    unitColumn: 'Unidad',
    typeColumn: 'Tipo',
    validityColumn: 'Vigencia',
    statusColumn: 'Estado',
    maxGuestsColumn: 'Personas',
    detailTitle: 'Detalle del pase',
    qrLabel: 'Código QR',
    downloadQr: 'Descargar QR',
    shareQr: 'Compartir',
    copyCode: 'Copiar código',
    codeCopied: '¡Copiado!',
    shareText: 'Pase de visita Ediflow',
    registeredByLabel: 'Registrado por',
    companionsLabel: 'Acompañantes',
    passTypes: {
      single_use: 'Uso único',
      recurring: 'Recurrente',
    },
    statuses: {
      active: 'Activo',
      used: 'Usado',
      expired: 'Vencido',
      cancelled: 'Cancelado',
    },
    form: {
      heading: 'Registrar invitado y emitir pase',
      unitLabel: 'Unidad',
      firstNameLabel: 'Nombre del invitado',
      docNumLabel: 'Documento (opcional)',
      passTypeLabel: 'Tipo de pase',
      maxGuestsLabel: 'Máximo de personas',
      companionsLabel: 'Acompañantes (opcional)',
      validFromLabel: 'Válido desde',
      validToLabel: 'Válido hasta',
      physicalDescHeading: 'Descripción física (obligatoria si no hay documento)',
      showPhysicalDesc: 'Mostrar descripción física',
      hidePhysicalDesc: 'Ocultar descripción física',
      companionPlaceholder: 'Nombre del acompañante',
      addCompanion: 'Agregar',
      removeCompanion: 'Quitar',
      companionsLockedHint: 'Aumenta el máximo de personas a más de 1 para agregar acompañantes.',
      genderLabel: 'Género',
      ageRangeLabel: 'Rango de edad',
      heightRangeLabel: 'Estatura',
      buildLabel: 'Complexión',
      genders: {
        male: 'Masculino',
        female: 'Femenino',
        other: 'Otro',
        unspecified: 'Sin especificar',
      },
      ageRanges: {
        under_18: 'Menor de 18',
        '18_25': '18 a 25',
        '26_35': '26 a 35',
        '36_50': '36 a 50',
        '51_65': '51 a 65',
        over_65: 'Mayor de 65',
      },
      heightRanges: {
        short: 'Baja',
        medium: 'Media',
        tall: 'Alta',
      },
      builds: {
        slim: 'Delgada',
        average: 'Media',
        heavy: 'Robusta',
      },
      submit: 'Emitir pase',
    },
  },
  requests: {
    title: 'Solicitudes e Incidentes',
    subtitle: 'Seguimiento de solicitudes, mantenimiento e incidentes de la propiedad.',
    loading: 'Cargando solicitudes...',
    loadError: 'No se pudieron cargar las solicitudes.',
    visibleTitle: 'Tus solicitudes visibles',
    empty: 'No hay solicitudes registradas.',
    generalTitle: 'Resumen general y de áreas comunes',
    generalEmpty: 'No hay reportes generales.',
  },
  entries: {
    title: 'Bitácora de Ingresos',
    subtitle: 'Registro de entradas por QR e ingresos manuales de excepción.',
    loading: 'Cargando ingresos...',
    loadError: 'No se pudo cargar la bitácora de ingresos.',
    empty: 'Sin ingresos registrados.',
    scanTitle: 'Escáner QR de portería',
    scanSubtitle: 'Valida un código QR o registra un ingreso manual de excepción.',
    manualEntryButton: 'Ingreso manual',
    guestColumn: 'Invitado',
    unitColumn: 'Unidad',
    typeColumn: 'Tipo',
    inAtColumn: 'Entrada',
    outAtColumn: 'Salida',
    approverColumn: 'Aprobado por',
    recorderColumn: 'Registrado por',
    noteColumn: 'Nota',
    insideStatus: 'En el edificio',
    checkOutButton: 'Registrar salida',
    checkingOut: 'Registrando...',
    entryTypes: {
      qr: 'QR',
      manual: 'Manual',
    },
    manualForm: {
      heading: 'Registrar ingreso manual de excepción',
      unitLabel: 'Unidad',
      guestLabel: 'Invitado',
      docNumLabel: 'Documento (opcional)',
      docNumPlaceholder: 'Número de documento',
      approverLabel: 'Aprobado por',
      inAtLabel: 'Fecha y hora de entrada',
      noteLabel: 'Nota (opcional)',
      notePlaceholder: 'Ej. Sin QR / QR vencido',
      submit: 'Registrar ingreso',
      submitting: 'Registrando...',
      error: 'No se pudo registrar el ingreso manual.',
    },
    scanner: {
      startCamera: 'Activar cámara',
      stopCamera: 'Detener cámara',
      cameraError: 'No se pudo acceder a la cámara. Usa el ingreso manual o verifica los permisos HTTPS.',
      manualLabel: 'Código QR manual',
      manualPlaceholder: 'Pega o escribe el código del pase',
      validateButton: 'Validar',
      validating: 'Validando...',
      scanAnother: 'Escanear otro',
      allowedTitle: 'Pase válido',
      deniedTitle: 'Ingreso no permitido',
      guestLabel: 'Invitado',
      unitLabel: 'Unidad',
      typeLabel: 'Tipo',
      statusLabel: 'Estado',
      validityLabel: 'Vigencia',
      docNumLabel: 'Documento (opcional)',
      docNumPlaceholder: 'Número de documento',
      noteLabel: 'Nota de excepción (opcional)',
      notePlaceholder: 'Ej. Autorizado sin documento',
      confirmEntry: 'Registrar ingreso',
      confirming: 'Registrando...',
      entryRecorded: 'Ingreso registrado correctamente.',
      recordError: 'No se pudo registrar el ingreso.',
      reasons: {
        not_found: 'No se encontró un pase con ese código en esta propiedad.',
        wrong_property: 'El pase pertenece a otra propiedad.',
        pass_cancelled: 'El pase fue cancelado.',
        pass_used: 'El pase de uso único ya fue utilizado.',
        pass_expired: 'El pase está vencido.',
        not_yet_valid: 'El pase aún no está vigente.',
        doc_num_or_note_required: 'El invitado no tiene documento registrado. Ingresa el documento o una nota de excepción.',
        unauthorized: 'No tienes permisos para registrar ingresos.',
      },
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
    signOut: 'Sign out',
    signingOut: 'Signing out...',
    active: 'Active',
    inactive: 'Inactive',
    saving: 'Saving...',
    saveShort: 'Save',
    yes: 'Yes',
    no: 'No',
    activate: 'Activate',
    deactivate: 'Deactivate',
    actions: 'Action',
    searchPlaceholder: 'Search...',
  },
  nav: {
    propertiesBack: '← Properties',
    selectProperty: 'Select property',
    settings: 'Settings',
    locations: 'Units & areas',
    contacts: 'Contacts',
    userRoles: 'Access & roles',
    guests: 'Guests',
    entries: 'Entries',
    requests: 'Requests',
  },
  settings: {
    title: 'Settings',
    subtitle: 'General parameters and editable catalogs for this property.',
    loading: 'Loading settings...',
    loadError: 'Could not load settings.',
    propertyDataTitle: 'Property details',
    parametersTitle: 'Property parameters',
    parametersEmpty: 'No parameters configured.',
    catalogsTitle: 'Catalogs',
    catalogsCardTitle: 'Editable options',
    catalogsDescription: 'Editable dropdown lists for this property (document types, services, etc.).',
    catalogsEmpty: 'No options registered.',
    manageButton: 'Manage',
    category: 'Category',
    code: 'Code',
    name: 'Name',
    status: 'Status',
    editPropertyButton: 'Edit property',
    addOptionButton: '+ New option',
    configLabels: {
      unit_user_cap: {
        label: 'Users per unit limit',
        description: 'Maximum number of active grants allowed on a single unit.',
      },
      owner_use_rented: {
        label: 'Owner use on rented unit',
        description: 'Allows the owner to use common areas and invite guests while the unit is rented.',
      },
    },
  },
  locations: {
    title: 'Physical structure',
    subtitle: 'Locations, private units, and common areas registered in this property.',
    loading: 'Loading structure...',
    loadError: 'Could not load physical structure.',
    locationsTitle: 'Locations',
    locationsEmpty: 'No locations.',
    unitsTitle: 'Private units',
    unitsEmpty: 'No private units.',
    areasTitle: 'Common areas',
    areasEmpty: 'No common areas.',
  },
  contacts: {
    title: 'Contacts',
    subtitle: 'Directory of people and companies linked to this property.',
    loading: 'Loading contacts...',
    loadError: 'Could not load contacts.',
    directoryTitle: 'Directory',
    directoryEmpty: 'No contacts registered.',
    relationshipsTitle: 'Relationships',
    relationshipsEmpty: 'No relationships registered.',
    code: 'Code',
    name: 'Name',
    type: 'Type',
    roles: 'Roles',
    status: 'Status',
    contact: 'Contact',
    role: 'Role',
    scope: 'Scope',
    propertyScope: 'Property',
    validity: 'Validity',
    inEffect: 'active',
    closed: 'Closed',
  },
  userRoles: {
    title: 'Roles & Access',
    subtitle: 'System grants linked to contacts and units.',
    loading: 'Loading roles...',
    loadError: 'Could not load roles.',
    empty: 'No roles registered.',
    contact: 'Contact',
    role: 'Role',
    unit: 'Unit',
    entireProperty: 'Entire property',
    status: 'Status',
    auth: 'Authorization',
    linked: 'Linked',
    pending: 'Pending',
  },
  forms: {
    property: { code: 'Code', name: 'Name', address: 'Address', submit: 'Save property' },
    config: { save: 'Save' },
    configOption: {
      category: 'Category',
      code: 'Code',
      name: 'Name',
      submit: 'Add option',
      adding: 'Adding...',
    },
    location: {
      codePlaceholder: 'Code (T1)',
      namePlaceholder: 'Name (Tower 1)',
      noParent: 'No parent location',
      submit: 'Add location',
    },
    space: {
      unitCodePlaceholder: 'Code (502)',
      unitNamePlaceholder: 'Name (Apt 502)',
      unitSubmit: 'Add unit',
      areaCodePlaceholder: 'Code (BBQ)',
      areaNamePlaceholder: 'Name (Grill)',
      areaSubmit: 'Add common area',
      noLocation: 'No location',
    },
    contact: {
      heading: 'Register contact',
      codePlaceholder: 'Code (C-01)',
      firstNamePlaceholder: 'First name',
      displayNamePlaceholder: 'Display name',
      lastNamePlaceholder: 'Last name (optional)',
      docNumPlaceholder: 'Document (optional)',
      phonePlaceholder: 'Phone (optional)',
      emailPlaceholder: 'Email (optional)',
      person: 'Person',
      company: 'Company',
      submit: 'Register',
    },
    relationship: {
      heading: 'Create relationship',
      contactPlaceholder: 'Contact...',
      unitPlaceholder: 'Unit...',
      propertyLevel: 'Property level',
      submit: 'Start relationship',
      end: 'End',
    },
    grantAccess: {
      heading: 'Grant access',
      contactPlaceholder: 'Contact...',
      unitPlaceholder: 'Unit...',
      entireProperty: 'Entire property',
      submit: 'Grant access',
    },
    userRoleActions: {
      final: 'Final',
      activate: 'Activate',
      suspend: 'Suspend',
      restore: 'Restore',
      revoke: 'Revoke',
    },
  },
  sidebar: {
    dashboard: 'Overview',
    switchProperty: 'Switch property',
    expand: 'Expand menu',
    collapse: 'Collapse menu',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    groups: {
      structure: 'Structure',
      people: 'People',
    },
  },
  dashboard: {
    title: 'Overview',
    subtitle: 'Property summary and recent activity.',
    loading: 'Loading overview...',
    loadError: 'Could not load the property overview.',
    unitsLabel: 'Active units',
    contactsLabel: 'Active contacts',
    activeUsersLabel: 'Active grants',
    pendingRequestsLabel: 'Pending requests',
    recentActivityTitle: 'Recent activity',
    recentActivityEmpty: 'No events recorded yet.',
    quickLinksTitle: 'Sections',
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
    title: 'Select property',
    subtitle:
      'Choose a building or condominium to view its information and activity.',
    loading: 'Loading properties...',
    errorTitle: 'Could not load properties',
    errorDescription:
      'Check your Supabase connection and your user RLS policies.',
    emptyTitle: 'No properties connected yet',
    emptyDescription:
      'Your user does not have active properties assigned in user_role yet.',
    quickLinksTitle: 'Explore property sections',
    overview: 'Overview',
    edit: 'Edit',
    createButton: 'Create property',
    createTitle: 'New property',
    createSubmit: 'Create',
    createSuccess: 'Property created.',
    editTitle: 'Edit property',
    editSubmit: 'Save changes',
    editSuccess: 'Property updated.',
    imageLabel: 'Building image (optional)',
    imageHint: 'PNG, JPG, or WEBP. A placeholder is shown if omitted.',
    assignButton: 'Assign',
    assignTitle: 'Assign manager',
    assignFullName: 'Full name',
    assignEmail: 'Email',
    assignSubmit: 'Assign manager',
    assignSuccess: 'Manager assigned (pending activation).',
    assignExistingMode: 'Existing manager',
    assignNewMode: 'New manager',
    assignSelectContact: 'Select manager',
    assignSelectPlaceholder: 'Choose a manager...',
    assignNoContacts: 'No managers registered yet.',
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
  guests: {
    title: 'Guests & Passes',
    subtitle: 'Guest registration and QR visit passes per unit.',
    loading: 'Loading guests...',
    loadError: 'Could not load guests.',
    empty: 'No visit passes registered.',
    newPassButton: 'New pass',
    cancelPassButton: 'Cancel pass',
    cancelledSuccess: 'Pass cancelled successfully.',
    guestColumn: 'Guest',
    unitColumn: 'Unit',
    typeColumn: 'Type',
    validityColumn: 'Validity',
    statusColumn: 'Status',
    maxGuestsColumn: 'Guests',
    detailTitle: 'Pass details',
    qrLabel: 'QR code',
    downloadQr: 'Download QR',
    shareQr: 'Share',
    copyCode: 'Copy code',
    codeCopied: 'Copied!',
    shareText: 'Ediflow visitor pass',
    registeredByLabel: 'Registered by',
    companionsLabel: 'Companions',
    passTypes: {
      single_use: 'Single use',
      recurring: 'Recurring',
    },
    statuses: {
      active: 'Active',
      used: 'Used',
      expired: 'Expired',
      cancelled: 'Cancelled',
    },
    form: {
      heading: 'Register guest and issue pass',
      unitLabel: 'Unit',
      firstNameLabel: 'Guest first name',
      docNumLabel: 'Document (optional)',
      passTypeLabel: 'Pass type',
      maxGuestsLabel: 'Max guests',
      companionsLabel: 'Companions (optional)',
      validFromLabel: 'Valid from',
      validToLabel: 'Valid to',
      physicalDescHeading: 'Physical description (required if document is absent)',
      showPhysicalDesc: 'Show physical description',
      hidePhysicalDesc: 'Hide physical description',
      companionPlaceholder: 'Companion name',
      addCompanion: 'Add',
      removeCompanion: 'Remove',
      companionsLockedHint: 'Increase max guests above 1 to add companions.',
      genderLabel: 'Gender',
      ageRangeLabel: 'Age range',
      heightRangeLabel: 'Height',
      buildLabel: 'Build',
      genders: {
        male: 'Male',
        female: 'Female',
        other: 'Other',
        unspecified: 'Unspecified',
      },
      ageRanges: {
        under_18: 'Under 18',
        '18_25': '18 to 25',
        '26_35': '26 to 35',
        '36_50': '36 to 50',
        '51_65': '51 to 65',
        over_65: 'Over 65',
      },
      heightRanges: {
        short: 'Short',
        medium: 'Medium',
        tall: 'Tall',
      },
      builds: {
        slim: 'Slim',
        average: 'Average',
        heavy: 'Heavy',
      },
      submit: 'Issue pass',
    },
  },
  requests: {
    title: 'Requests & Incidents',
    subtitle: 'Track property requests, maintenance, and incidents.',
    loading: 'Loading requests...',
    loadError: 'Could not load requests.',
    visibleTitle: 'Your visible requests',
    empty: 'No requests found.',
    generalTitle: 'General & common area summary',
    generalEmpty: 'No general reports.',
  },
  entries: {
    title: 'Entries Log',
    subtitle: 'Record of QR entries and manual exception check-ins.',
    loading: 'Loading entries...',
    loadError: 'Could not load entries log.',
    empty: 'No entries recorded.',
    scanTitle: 'Front desk QR scanner',
    scanSubtitle: 'Validate a QR code or record a manual entry exception.',
    manualEntryButton: 'Manual entry',
    guestColumn: 'Guest',
    unitColumn: 'Unit',
    typeColumn: 'Type',
    inAtColumn: 'Check-in',
    outAtColumn: 'Check-out',
    approverColumn: 'Approved by',
    recorderColumn: 'Recorded by',
    noteColumn: 'Note',
    insideStatus: 'Inside',
    checkOutButton: 'Check out',
    checkingOut: 'Recording...',
    entryTypes: {
      qr: 'QR',
      manual: 'Manual',
    },
    manualForm: {
      heading: 'Record manual entry exception',
      unitLabel: 'Unit',
      guestLabel: 'Guest',
      docNumLabel: 'Document (optional)',
      docNumPlaceholder: 'Document number',
      approverLabel: 'Approved by',
      inAtLabel: 'Check-in date and time',
      noteLabel: 'Note (optional)',
      notePlaceholder: 'E.g. No QR / Expired QR',
      submit: 'Record entry',
      submitting: 'Recording...',
      error: 'Could not record the manual entry.',
    },
    scanner: {
      startCamera: 'Start camera',
      stopCamera: 'Stop camera',
      cameraError: 'Could not access the camera. Use manual input or check HTTPS permissions.',
      manualLabel: 'Manual QR code',
      manualPlaceholder: 'Paste or type the pass code',
      validateButton: 'Validate',
      validating: 'Validating...',
      scanAnother: 'Scan another',
      allowedTitle: 'Valid pass',
      deniedTitle: 'Entry denied',
      guestLabel: 'Guest',
      unitLabel: 'Unit',
      typeLabel: 'Type',
      statusLabel: 'Status',
      validityLabel: 'Validity',
      docNumLabel: 'Document (optional)',
      docNumPlaceholder: 'Document number',
      noteLabel: 'Exception note (optional)',
      notePlaceholder: 'E.g. Authorized without ID',
      confirmEntry: 'Check in',
      confirming: 'Recording...',
      entryRecorded: 'Entry recorded successfully.',
      recordError: 'Could not record the entry.',
      reasons: {
        not_found: 'No pass found with that code in this property.',
        wrong_property: 'The pass belongs to another property.',
        pass_cancelled: 'The pass was cancelled.',
        pass_used: 'The single-use pass has already been used.',
        pass_expired: 'The pass has expired.',
        not_yet_valid: 'The pass is not valid yet.',
        doc_num_or_note_required: 'The guest has no document on file. Enter the document or an exception note.',
        unauthorized: 'You do not have permission to record entries.',
      },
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
