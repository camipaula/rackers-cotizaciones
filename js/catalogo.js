/* Catálogo de la empresa (versión 2).
   Fuente: Rackers_Selector.xlsx (configuraciones por nivel, recetas de marco, despiece) y
   Base_Datos_.xlsx (holguras, pallets, cajas, montacargas, apoyos, elementos fijos, accesorios, servicios).
   Medidas en mm salvo que se indique otra unidad. Precios en USD sin IVA.
   null = PENDIENTE (dato desconocido; no es cero). Se completa desde la pantalla «Catálogos». */
window.CATALOGO_VERSION = 2;

window.CATALOGO_INICIAL = {
  version: 2,

  // Configuraciones estándar POR NIVEL (catálogo reducido: 2 por categoría).
  // capacidad = carga objetivo (kg/nivel), sirve para simular. capAprobada / aprobada las completa Ingeniería.
  configs: [
    { codigo: 'RS-2000-A', familia: 'Paletizado', clase: 'Pesada',  capacidad: 2000, capAprobada: null, aprobada: false, largo: 2200, alto: 5000, fondo: 1100, perfil: 'G100',         espMarco: 2, viga: 'E100',  espViga: '2',     refCarga: '2 TN',  vigasNivel: 2, extremosNivel: 4, segurosNivel: 4,    apoyo: 'Apoyo pallet por definir' },
    { codigo: 'RS-2000-B', familia: 'Paletizado', clase: 'Pesada',  capacidad: 2000, capAprobada: null, aprobada: false, largo: 2600, alto: 5000, fondo: 1100, perfil: 'G100',         espMarco: 2, viga: 'E125',  espViga: '3 + 2', refCarga: '2,5 TN', vigasNivel: 2, extremosNivel: 4, segurosNivel: 4,    apoyo: 'Apoyo pallet por definir' },
    { codigo: 'RS-1000-A', familia: 'Paletizado', clase: 'Pesada',  capacidad: 1000, capAprobada: null, aprobada: false, largo: 1200, alto: 5000, fondo: 1100, perfil: 'G100',         espMarco: 2, viga: 'E100',  espViga: '2',     refCarga: '2 TN',  vigasNivel: 2, extremosNivel: 4, segurosNivel: 4,    apoyo: 'Apoyo pallet por definir' },
    { codigo: 'RS-1000-B', familia: 'Paletizado', clase: 'Pesada',  capacidad: 1000, capAprobada: null, aprobada: false, largo: 2400, alto: 5000, fondo: 1100, perfil: 'G100',         espMarco: 2, viga: 'E100',  espViga: '2',     refCarga: '2 TN',  vigasNivel: 2, extremosNivel: 4, segurosNivel: 4,    apoyo: 'Apoyo pallet por definir' },
    { codigo: 'RM-500-A',  familia: 'Manual',     clase: 'Mediana', capacidad: 500,  capAprobada: null, aprobada: false, largo: 1000, alto: 2400, fondo: 450,  perfil: 'M55 nacional', espMarco: 2, viga: 'EG65',  espViga: '2',     refCarga: '500',   vigasNivel: 2, extremosNivel: 4, segurosNivel: null, apoyo: 'Tablero de madera' },
    { codigo: 'RM-500-B',  familia: 'Manual',     clase: 'Mediana', capacidad: 500,  capAprobada: null, aprobada: false, largo: 1200, alto: 2400, fondo: 600,  perfil: 'M55 nacional', espMarco: 2, viga: 'EG85',  espViga: '2',     refCarga: '550',   vigasNivel: 2, extremosNivel: 4, segurosNivel: null, apoyo: 'Entrepaño metálico' },
    { codigo: 'RM-300-A',  familia: 'Manual',     clase: 'Mediana', capacidad: 300,  capAprobada: null, aprobada: false, largo: 1000, alto: 2000, fondo: 350,  perfil: 'M55 nacional', espMarco: 2, viga: 'EG65',  espViga: '1,4',   refCarga: '300',   vigasNivel: 2, extremosNivel: 4, segurosNivel: null, apoyo: 'Tablero de madera' },
    { codigo: 'RM-300-B',  familia: 'Manual',     clase: 'Mediana', capacidad: 300,  capAprobada: null, aprobada: false, largo: 1200, alto: 2400, fondo: 450,  perfil: 'M55 nacional', espMarco: 2, viga: 'EG65',  espViga: '1,4',   refCarga: '300',   vigasNivel: 2, extremosNivel: 4, segurosNivel: null, apoyo: 'Entrepaño metálico' },
    { codigo: 'RM-150-A',  familia: 'Manual',     clase: 'Liviana', capacidad: 150,  capAprobada: null, aprobada: false, largo: 1000, alto: 2000, fondo: 300,  perfil: 'M55 nacional', espMarco: 2, viga: 'V4020', espViga: '1,4',   refCarga: '150',   vigasNivel: 2, extremosNivel: 4, segurosNivel: null, apoyo: 'Entrepaño metálico' },
    { codigo: 'RM-150-B',  familia: 'Manual',     clase: 'Liviana', capacidad: 150,  capAprobada: null, aprobada: false, largo: 1200, alto: 2000, fondo: 350,  perfil: 'M55 nacional', espMarco: 2, viga: 'V4020', espViga: '1,4',   refCarga: '150',   vigasNivel: 2, extremosNivel: 4, segurosNivel: null, apoyo: 'Entrepaño metálico' }
  ],

  // Recetas POR MARCO completo (clave = perfil|alto|fondo|espesor). precio = precio del marco completo.
  marcos: [
    { perfil: 'G100',         alto: 5000, fondo: 1100, esp: 2, perfilIzq: 1, perfilDer: 1, riostraH: 3,    riostraD: 7,    baseRiostra: 12,   soporteRiostra: 12,   placaBase: 2,    pernos: 12,   tuercas: 12,   anclajes: 4,    precio: null, fuente: 'OT 836: receta G100 5000×1100; montaje por validar' },
    { perfil: 'M55 nacional', alto: 2400, fondo: 450,  esp: 2, perfilIzq: 1, perfilDer: 1, riostraH: null, riostraD: null, baseRiostra: null, soporteRiostra: null, placaBase: null, pernos: null, tuercas: null, anclajes: null, precio: null, fuente: 'Fichas M55 p. 8–9: perfiles; receta restante pendiente' },
    { perfil: 'M55 nacional', alto: 2400, fondo: 600,  esp: 2, perfilIzq: 1, perfilDer: 1, riostraH: null, riostraD: null, baseRiostra: null, soporteRiostra: null, placaBase: null, pernos: null, tuercas: null, anclajes: null, precio: null, fuente: 'Fichas M55 p. 8–9: perfiles; receta restante pendiente' },
    { perfil: 'M55 nacional', alto: 2000, fondo: 350,  esp: 2, perfilIzq: 1, perfilDer: 1, riostraH: null, riostraD: null, baseRiostra: null, soporteRiostra: null, placaBase: null, pernos: null, tuercas: null, anclajes: null, precio: null, fuente: 'Fichas M55 p. 8–9: perfiles; receta restante pendiente' },
    { perfil: 'M55 nacional', alto: 2000, fondo: 300,  esp: 2, perfilIzq: 1, perfilDer: 1, riostraH: null, riostraD: null, baseRiostra: null, soporteRiostra: null, placaBase: null, pernos: null, tuercas: null, anclajes: null, precio: null, fuente: 'Fichas M55 p. 8–9: perfiles; receta restante pendiente' }
  ],

  // Precio de cada viga completa (referencia + largo). Pendiente hasta que la empresa lo pase.
  vigas: [
    { viga: 'E100',  largo: 2200, precio: null }, { viga: 'E125',  largo: 2600, precio: null },
    { viga: 'E100',  largo: 1200, precio: null }, { viga: 'E100',  largo: 2400, precio: null },
    { viga: 'EG65',  largo: 1000, precio: null }, { viga: 'EG85',  largo: 1200, precio: null },
    { viga: 'EG65',  largo: 1200, precio: null }, { viga: 'V4020', largo: 1000, precio: null },
    { viga: 'V4020', largo: 1200, precio: null }
  ],

  // Despiece de vigas selectivas (fabricación; informativo, no se suma a la compra)
  despiece: [
    ...['RS-2000-A|E100 2200 mm|2200 × 200|205 × 105|Plancha LC 2 mm', 'RS-1000-A|E100 1200 mm|1200 × 200|205 × 105|Plancha LC 2 mm', 'RS-1000-B|E100 2400 mm|2400 × 200|205 × 105|Plancha LC 2 mm']
      .flatMap(t => { const [config, ref, corte, con, mat] = t.split('|'); return [
        { config, ref, componente: 'Viga encajonada A', porNivel: 2, corte, material: mat },
        { config, ref, componente: 'Viga encajonada B', porNivel: 2, corte, material: mat },
        { config, ref, componente: 'Conector izquierdo', porNivel: 2, corte: con, material: 'Plancha LC 3 mm' },
        { config, ref, componente: 'Conector derecho', porNivel: 2, corte: con, material: 'Plancha LC 3 mm' },
        { config, ref, componente: 'Seguro viga', porNivel: 4, corte: '—', material: 'Seguro rack selectivo nacional' }]; }),
    { config: 'RS-2000-B', ref: 'E125 2600 mm', componente: 'Viga encajonada A', porNivel: 2, corte: '2600 × 225', material: 'Canal U 125×50 3 mm' },
    { config: 'RS-2000-B', ref: 'E125 2600 mm', componente: 'Viga encajonada B', porNivel: 2, corte: '2400 × 225', material: 'Canal U 125×50 2 mm' },
    { config: 'RS-2000-B', ref: 'E125 2600 mm', componente: 'Conector izquierdo', porNivel: 2, corte: '280 × 105', material: 'Plancha LC 3 mm' },
    { config: 'RS-2000-B', ref: 'E125 2600 mm', componente: 'Conector derecho', porNivel: 2, corte: '280 × 105', material: 'Plancha LC 3 mm' },
    { config: 'RS-2000-B', ref: 'E125 2600 mm', componente: 'Seguro viga', porNivel: 4, corte: '—', material: 'Seguro rack selectivo nacional' }
  ],

  // Superficies de apoyo por nivel (tableros y entrepaños) según viga, largo y fondo
  apoyos: [
    ...[['EG85', 1000, [[300, 4.19], [350, 4.64], [450, 5.53], [600, 6.86]]], ['EG65', 1000, [[300, 4.19], [350, 4.64], [450, 5.53], [600, 6.86]]]]
      .flatMap(([grupo, largo, fs]) => fs.map(([fondo, precio]) => ({ grupo, tipo: 'Tablero de madera', largo, fondo, unidades: 1, dimension: `990 × ${fondo - 54} × 15 mm`, precio }))),
    ...['EG85', 'EG65'].flatMap(grupo => [[300, 1.29, 4.63], [350, 1.42, 5.17], [450, 1.70, 6.24], [600, 2.12, 7.85]].flatMap(([fondo, pe, pt]) => [
      { grupo, tipo: 'Entrepaño metálico', largo: 1200, fondo, unidades: 6, dimension: `199 × ${fondo - 54} × 1,4 mm`, precio: pe },
      { grupo, tipo: 'Tablero de madera', largo: 1200, fondo, unidades: 1, dimension: `1190 × ${fondo - 54} × 15 mm`, precio: pt }])),
    ...[[1000, 5, [[300, 1.32, 4.30], [350, 1.46, 4.74], [450, 1.74, 5.64], [600, 2.15, 6.97]]], [1200, 6, [[300, 1.32, 4.76], [350, 1.46, 5.30], [450, 1.74, 6.37], [600, 2.15, 7.98]]]]
      .flatMap(([largo, n, fs]) => fs.flatMap(([fondo, pe, pt]) => [
        { grupo: 'V4020', tipo: 'Entrepaño metálico', largo, fondo, unidades: n, dimension: `199 × ${fondo - 42} × 1,4 mm`, precio: pe },
        { grupo: 'V4020', tipo: 'Tablero de madera', largo, fondo, unidades: 1, dimension: `${largo - 10} × ${fondo - 42} × 15 mm`, precio: pt }]))
  ],

  // Elementos fijos (RP = paletizado, RM = manual)
  fijos: [
    { cod: 'RKS-SEG-RM', descripcion: 'Seguro de viga (pin)',              familia: 'RM', unidad: 'UND', precio: 0.25 },
    { cod: 'RKS-PLB-RM', descripcion: 'Placa base',                        familia: 'RM', unidad: 'UND', precio: 3.20 },
    { cod: 'RKS-ANC-RM', descripcion: 'Anclaje (tarugo + tornillo)',       familia: 'RM', unidad: 'UND', precio: 0.80 },
    { cod: 'RKS-KIT-RM', descripcion: 'Kit de tornillería del módulo',     familia: 'RM', unidad: 'KIT', precio: 2.50 },
    { cod: 'RKS-NIV-RM', descripcion: 'Placa de nivelación',               familia: 'RM', unidad: 'UND', precio: 4.00 },
    { cod: 'RKS-SEG-RP', descripcion: 'Seguro de viga (pin de seguridad)', familia: 'RP', unidad: 'UND', precio: 0.65 },
    { cod: 'RKS-PLB-RP', descripcion: 'Placa base',                        familia: 'RP', unidad: 'UND', precio: 9.50 },
    { cod: 'RKS-ANC-RP', descripcion: 'Anclaje expansivo 1/2"',            familia: 'RP', unidad: 'UND', precio: 2.90 },
    { cod: 'RKS-KIT-RP', descripcion: 'Kit de tornillería del módulo',     familia: 'RP', unidad: 'KIT', precio: 6.00 },
    { cod: 'RKS-NIV-RP', descripcion: 'Placa de nivelación',               familia: 'RP', unidad: 'UND', precio: 12.00 }
  ],

  pallets: [
    { nombre: 'Pallet estándar GMA 1200×1000', largo: 1200, ancho: 1000, alto: 150 },
    { nombre: 'Europallet 1200×800',           largo: 1200, ancho: 800,  alto: 150 },
    { nombre: 'Pallet cuadrado 1100×1100',     largo: 1100, ancho: 1100, alto: 150 },
    { nombre: 'Pallet cuadrado 1000×1000',     largo: 1000, ancho: 1000, alto: 130 },
    { nombre: 'Pallet cuadrado 1200×1200',     largo: 1200, ancho: 1200, alto: 170 },
    { nombre: 'Pallet 1300×1100',              largo: 1300, ancho: 1100, alto: 150 }
  ],
  cajas: [
    { nombre: 'Caja pequeña 300×200×150',          largo: 300,  ancho: 200, alto: 150, peso: 3 },
    { nombre: 'Caja 400×300×200',                  largo: 400,  ancho: 300, alto: 200, peso: 6 },
    { nombre: 'Caja 400×300×300',                  largo: 400,  ancho: 300, alto: 300, peso: 9 },
    { nombre: 'Caja 500×350×250',                  largo: 500,  ancho: 350, alto: 250, peso: 10 },
    { nombre: 'Caja 600×400×200',                  largo: 600,  ancho: 400, alto: 200, peso: 12 },
    { nombre: 'Caja 600×400×300',                  largo: 600,  ancho: 400, alto: 300, peso: 16 },
    { nombre: 'Caja 600×400×400',                  largo: 600,  ancho: 400, alto: 400, peso: 20 },
    { nombre: 'Caja 800×400×400',                  largo: 800,  ancho: 400, alto: 400, peso: 24 },
    { nombre: 'Bidón 20 L 300×300×400',            largo: 300,  ancho: 300, alto: 400, peso: 22 },
    { nombre: 'Caja de herramientas 500×300×250',  largo: 500,  ancho: 300, alto: 250, peso: 18 },
    { nombre: 'Caja grande 1000×500×500',          largo: 1000, ancho: 500, alto: 500, peso: 35 }
  ],
  montacargas: [
    { codigo: 'MC-01', tipo: 'Contrabalanceado',   modelo: 'Contrabalanceado eléctrico 1,5 t',     capacidad: 1500, elevacion: 4500, giro: 2100, pasillo: 3400 },
    { codigo: 'MC-02', tipo: 'Contrabalanceado',   modelo: 'Contrabalanceado a combustión 2,5 t', capacidad: 2500, elevacion: 6000, giro: 2300, pasillo: 3700 },
    { codigo: 'MC-03', tipo: 'Retráctil',          modelo: 'Retráctil eléctrico 1,6 t',           capacidad: 1600, elevacion: 8000, giro: 1900, pasillo: 2800 },
    { codigo: 'MC-04', tipo: 'Retráctil',          modelo: 'Retráctil eléctrico 2,0 t',           capacidad: 2000, elevacion: 9500, giro: 2000, pasillo: 2900 },
    { codigo: 'MC-05', tipo: 'Apilador eléctrico', modelo: 'Apilador eléctrico 1,0 t',            capacidad: 1000, elevacion: 3200, giro: 1500, pasillo: 2200 },
    { codigo: 'MC-06', tipo: 'Apilador eléctrico', modelo: 'Apilador eléctrico 1,5 t',            capacidad: 1500, elevacion: 4500, giro: 1600, pasillo: 2300 }
  ],

  // Accesorios. Precio unitario = fijo + USD/m² × área del nivel (largo × fondo).
  // regla: nivel = por cada nivel elevado · marco = por cada marco · proyecto = cantidad que define Ingeniería.
  accesorios: [
    { id: 'ACC-DUR', nombre: 'Durmiente',                fijo: 18, m2: 0,  familia: 'Ambas', regla: 'nivel',    porUnidad: 2 },
    { id: 'ACC-MAL', nombre: 'Malla de nivel',           fijo: 0,  m2: 18, familia: 'Ambas', regla: 'nivel',    porUnidad: 1 },
    { id: 'ACC-BAN', nombre: 'Bandeja metálica',         fijo: 0,  m2: 26, familia: 'RM',    regla: 'nivel',    porUnidad: 1 },
    { id: 'ACC-TAB', nombre: 'Tablero o base de madera', fijo: 0,  m2: 11, familia: 'Ambas', regla: 'nivel',    porUnidad: 1 },
    { id: 'ACC-DIS', nombre: 'Distanciador',             fijo: 8,  m2: 0,  familia: 'Ambas', regla: 'proyecto', porUnidad: 1 },
    { id: 'ACC-PRO', nombre: 'Protector de columna',     fijo: 45, m2: 0,  familia: 'Ambas', regla: 'proyecto', porUnidad: 1 }
  ],
  colores: {
    perfil: ['Azul', 'Gris', 'Negro'],
    viga:   ['Naranja', 'Amarillo', 'Azul']
  },
  // Servicios. unidad: módulo, marco, viaje o fijo.
  servicios: [
    { id: 'SRV-FOS', nombre: 'Preparación del metal (fosfato)', unidad: 'módulo', precio: 18 },
    { id: 'SRV-INS', nombre: 'Instalación',                     unidad: 'módulo', precio: 65 },
    { id: 'SRV-TRA', nombre: 'Transporte a obra',               unidad: 'viaje',  precio: 280 },
    { id: 'SRV-ANC', nombre: 'Anclaje en sitio (perforación)',  unidad: 'marco',  precio: 14 },
    { id: 'SRV-PIN', nombre: 'Pintura especial bajo pedido',    unidad: 'módulo', precio: 22 }
  ],
  // Opciones de peso por nivel (kg) para la lista desplegable
  pesos: {
    Paletizado: [500, 800, 1000, 1200, 1500, 2000],
    Manual: [50, 100, 150, 200, 300, 400, 450, 500, 550]
  },
  // Holguras técnicas (mm). RM = manual, RP = pallet.
  holguras: {
    ci_RM: 20, ce_RM: 20, cf_RM: 30, cv_RM: 60, base_RM: 150, tope_RM: 100, techo_RM: 200,
    ci_RP: 100, ce_RP: 75, vol_RP: 100, cv_RP: 150, base_RP: 200, tope_RP: 100, techo_RP: 300,
    elev_extra: 150, margen_cap: 0
  },
  parametros: {
    modo: 'Simulación',            // Simulación: compara carga objetivo · Operativo: exige aprobación de Ingeniería
    iva: 15,
    recordarDia: 4,                // «en riesgo» desde el día 4
    escalarDia: 6,                 // «vencida» desde el día 6
    meta: 5,                       // estándar comercial (días)
    metaCumplimiento: 80,          // % de cotizaciones dentro de 5 días
    lineaBase: 7,                  // días (etapa Medir)
    lineaBaseCumplimiento: 40.8,   // % dentro de 5 días (etapa Medir)
    diasNoEjecutada: 30,           // sin respuesta del cliente → No ejecutada
    textoPago: 'Forma de pago: 50 % de anticipo con la orden de compra y 50 % contra entrega. Validez de la oferta: 15 días.',
    textoGarantia: 'Garantía: 1 año contra defectos de fabricación, con el uso dentro de la capacidad de carga indicada.'
  }
};

// Opciones fijas de formularios
window.OPCIONES = {
  alcance:      ['Nuevo', 'Ampliación', 'Rediseño', 'Reemplazo', 'Otro'],
  edificacion:  ['Galpón', 'Bodega', 'Local', 'Otro'],
  ambiente:     ['Temperatura ambiente', 'Húmedo', 'Frío', 'Otro'],
  piso:         ['Hormigón pulido', 'Hormigón rugoso', 'Asfalto', 'Otro'],
  dias:         [5, 10, 15, 20, 25],
  paises:       [{ v: '+593', l: 'Ecuador +593' }, { v: '+57', l: 'Colombia +57' }, { v: '+51', l: 'Perú +51' }, { v: '+1', l: 'EE. UU. +1' }, { v: 'otro', l: 'Otro país' }]
};
