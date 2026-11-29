/* Catálogos iniciales ILUSTRATIVOS.
   Se reemplazan por los reales de la empresa desde la pantalla «Catálogos» (o editando este archivo).
   Medidas en mm salvo que se indique otra unidad. Precios en USD sin IVA. */
window.CATALOGO_INICIAL = {
  componentes: [
    { id: 'MAR-4800-1000',  nombre: 'Marco (bastidor)',            medida: '4800 × 1000', precio: 165.00 },
    { id: 'MAR-4800-1000R', nombre: 'Marco (bastidor) reforzado',  medida: '4800 × 1000', precio: 198.00 },
    { id: 'MAR-3600-1000',  nombre: 'Marco (bastidor)',            medida: '3600 × 1000', precio: 128.00 },
    { id: 'MAR-6000-1100',  nombre: 'Marco (bastidor) reforzado',  medida: '6000 × 1100', precio: 236.00 },
    { id: 'MAR-2400-600',   nombre: 'Marco (bastidor) liviano',    medida: '2400 × 600',  precio: 72.00 },
    { id: 'VIG-2700',       nombre: 'Par de vigas',                medida: '2700',        precio: 118.00 },
    { id: 'VIG-2700R',      nombre: 'Par de vigas reforzadas',     medida: '2700',        precio: 146.00 },
    { id: 'VIG-2300',       nombre: 'Par de vigas',                medida: '2300',        precio: 98.00 },
    { id: 'VIG-1800',       nombre: 'Par de vigas livianas',       medida: '1800',        precio: 54.00 },
    { id: 'SEG',            nombre: 'Seguro de viga',              medida: '—',           precio: 0.80 },
    { id: 'PLB',            nombre: 'Placa base y pernos',         medida: '3/8 × 3"',    precio: 7.20 }
  ],
  // Módulo estándar: largo = largo de la viga (frente), alto = alto del marco, fondo = fondo del marco.
  modulos: [
    { codigo: 'M-2748',  largo: 2700, alto: 4800, fondo: 1000, capacidad: 2200, perfil: 'Perfil 80 × 60',  viga: 'Viga 100 × 50', marco: 'MAR-4800-1000',  vigaComp: 'VIG-2700',  nivelesSugeridos: 4 },
    { codigo: 'M-2748R', largo: 2700, alto: 4800, fondo: 1000, capacidad: 3000, perfil: 'Perfil 90 × 70',  viga: 'Viga 120 × 50', marco: 'MAR-4800-1000R', vigaComp: 'VIG-2700R', nivelesSugeridos: 4 },
    { codigo: 'M-2336',  largo: 2300, alto: 3600, fondo: 1000, capacidad: 1500, perfil: 'Perfil 80 × 60',  viga: 'Viga 90 × 50',  marco: 'MAR-3600-1000',  vigaComp: 'VIG-2300',  nivelesSugeridos: 3 },
    { codigo: 'M-2760',  largo: 2700, alto: 6000, fondo: 1100, capacidad: 2500, perfil: 'Perfil 90 × 70',  viga: 'Viga 120 × 50', marco: 'MAR-6000-1100',  vigaComp: 'VIG-2700R', nivelesSugeridos: 5 },
    { codigo: 'M-1824L', largo: 1800, alto: 2400, fondo: 600,  capacidad: 300,  perfil: 'Perfil 60 × 40',  viga: 'Viga 60 × 40',  marco: 'MAR-2400-600',   vigaComp: 'VIG-1800',  nivelesSugeridos: 5 }
  ],
  // Medidas configuradas para las listas desplegables (mm).
  medidas: {
    palletAltura:      [120, 144, 150, 160],
    palletLongitud:    [1000, 1100, 1200],
    palletProfundidad: [800, 1000, 1200],
    cargaAltura:       [800, 1000, 1200, 1400, 1600, 1800, 2000],
    cajaAltura:        [200, 300, 400, 500, 600],
    cajaLongitud:      [300, 400, 500, 600, 800],
    cajaProfundidad:   [300, 400, 500, 600]
  },
  // Montacargas estándar: al elegir el tipo se completan solos (m).
  montacargas: [
    { tipo: 'Contrabalanceado',   giro: 2.1, pasillo: 3.4, operacion: 'Frontal',            a: 2.2, b: 1.1, c: 2.1 },
    { tipo: 'Retráctil',          giro: 1.6, pasillo: 2.8, operacion: 'Frontal retráctil',  a: 1.6, b: 1.2, c: 2.3 },
    { tipo: 'Apilador eléctrico', giro: 1.5, pasillo: 2.5, operacion: 'Frontal',            a: 1.8, b: 0.9, c: 2.0 },
    { tipo: 'Trilateral',         giro: 1.8, pasillo: 1.8, operacion: 'Lateral',            a: 2.6, b: 1.5, c: 2.4 },
    { tipo: 'Transpaleta manual', giro: 1.4, pasillo: 2.0, operacion: 'Manual a nivel de piso', a: 1.5, b: 0.7, c: 1.2 }
  ],
  accesorios: [
    { id: 'DUR', nombre: 'Durmiente',                    precio: 18.00 },
    { id: 'MAL', nombre: 'Malla',                        precio: 35.00 },
    { id: 'BAN', nombre: 'Bandeja',                      precio: 28.00 },
    { id: 'TAB', nombre: 'Tablero',                      precio: 24.00 },
    { id: 'DIS', nombre: 'Distanciador',                 precio: 4.50 },
    { id: 'PNV', nombre: 'Placa de nivelación',          precio: 3.50 },
    { id: 'PCM', nombre: 'Protector de columna metálico', precio: 22.00 },
    { id: 'PCP', nombre: 'Protector de columna plástico', precio: 15.00 }
  ],
  colores: {
    perfil: ['Azul', 'Gris', 'Negro'],
    viga:   ['Naranja', 'Amarillo', 'Azul']
  },
  // Servicios adicionales de la propuesta. porModulo = precio × cantidad de módulos; si no, precio fijo.
  servicios: [
    { id: 'FOS', nombre: 'Preparación del metal (fosfato)', precio: 40.00, porModulo: true },
    { id: 'TRI', nombre: 'Transporte e instalación',        precio: 480.00, porModulo: false }
  ],
  parametros: {
    iva: 15,
    recordarDia: 3,
    escalarDia: 4,
    meta: 4.5,
    lineaBase: 5.8,
    textoPago: 'Forma de pago: 50 % de anticipo con la orden de compra y 50 % contra entrega. Validez de la oferta: 15 días.',
    textoGarantia: 'Garantía: 1 año contra defectos de fabricación, con el uso dentro de la capacidad de carga indicada.'
  }
};

// Opciones fijas de formularios
window.OPCIONES = {
  alcance:      ['Nuevo', 'Ampliación', 'Rediseño', 'Reemplazo', 'Otro'],
  edificacion:  ['Galpón', 'Bodega', 'Local', 'Otro'],
  ambiente:     ['Temperatura ambiente', 'Húmedo', 'Frío', 'Otro'],
  clasificacion:['Pesada', 'Mediana', 'Liviana'],
  piso:         ['Hormigón pulido', 'Hormigón rugoso', 'Asfalto', 'Otro'],
  dias:         [5, 10, 15, 20, 25]
};
