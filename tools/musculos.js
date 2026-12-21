/* Qué músculos trabaja cada ejercicio.
   [primarios, secundarios] — los primarios se pintan a plena opacidad.

   ⚠️ Esto es criterio de entrenamiento, y lo rellené yo, no Jhon. Las máquinas
   con nombre comercial dependían de cómo estén montadas en SU gimnasio, así que
   estaban marcadas REVISAR hasta que él las confirmó (02/09/2026):
   - Apertura horizontal = contractor/pec-deck → pectoral. (Si algún día cambia
     a apertura INVERSA, pasa a deltoides posterior + romboides.)
   - Fondos capitán / captain's chair = silla romana, elevación de rodillas →
     abdomen. NO son fondos en paralelas, que ya están aparte y van a
     pectoral + tríceps.
   - V-Squat, Perfect Squat machine y Linear leg press → las tres igual,
     cuádriceps+glúteo con isquios de apoyo. */

module.exports = {
  // ── Core / abdomen ──
  abdominales_oblicuos:        [['oblicuo'], ['abdominal']],
  crunch:                      [['abdominal'], []],
  crunch_bicicleta:            [['abdominal', 'oblicuo'], []],
  crunch_cable:                [['abdominal'], ['oblicuo']],
  dead_bug:                    [['abdominal'], ['lumbar']],
  elevacion_de_piernas:        [['abdominal'], ['cuadriceps']],
  elevacion_de_piernas_colgado:[['abdominal'], ['oblicuo', 'antebrazo']],
  plancha:                     [['abdominal'], ['oblicuo', 'lumbar']],
  plancha_lateral:             [['oblicuo'], ['abdominal', 'deltoides']],
  pallof_press:                [['oblicuo'], ['abdominal']],

  // ── Cardio ──
  burpees:                     [['cuadriceps', 'pectoral'], ['abdominal', 'deltoides', 'gluteo']],
  caminadora:                  [['cuadriceps', 'gemelo'], ['isquios', 'gluteo']],
  caminadora_inclinada:        [['gluteo', 'isquios'], ['cuadriceps', 'gemelo']],
  hiit_caminadora:             [['cuadriceps', 'gemelo'], ['isquios', 'gluteo']],
  jump_squats:                 [['cuadriceps', 'gluteo'], ['gemelo', 'isquios']],
  mountain_climbers:           [['abdominal'], ['oblicuo', 'cuadriceps', 'deltoides']],

  // ── Pecho ──
  apertura_horizontal_maquina: [['pectoral'], ['deltoides']],
  cruces_polea:                [['pectoral'], ['deltoides']],
  cruces_polea_alta:           [['pectoral'], ['deltoides']],
  press_banca:                 [['pectoral'], ['triceps', 'deltoides']],
  press_banca_barra:           [['pectoral'], ['triceps', 'deltoides']],
  press_banca_mancuernas:      [['pectoral'], ['triceps', 'deltoides']],
  press_banca_plano_mancuernas:[['pectoral'], ['triceps', 'deltoides']],
  press_banca_inclinado:       [['pectoral', 'deltoides'], ['triceps']],
  press_banca_inclinado_mancuernas:[['pectoral', 'deltoides'], ['triceps']],
  press_inclinado:             [['pectoral', 'deltoides'], ['triceps']],
  press_inclinado_barra:       [['pectoral', 'deltoides'], ['triceps']],
  press_inclinado_mancuernas:  [['pectoral', 'deltoides'], ['triceps']],
  fondos:                      [['pectoral', 'triceps'], ['deltoides']],
  fondos_en_paralelas:         [['pectoral', 'triceps'], ['deltoides']],
  fondos_lastrados:            [['pectoral', 'triceps'], ['deltoides']],
  fondos_capitan:              [['abdominal'], ['oblicuo']],   // silla romana: es abdomen
  fondos_captain_s_chair:      [['abdominal'], ['oblicuo']],
  pullover_mancuerna:          [['dorsal', 'pectoral'], ['triceps']],
  pullover_polea:              [['dorsal'], ['pectoral', 'triceps']],

  // ── Espalda ──
  dominadas:                   [['dorsal'], ['biceps', 'romboides', 'antebrazo']],
  dominadas_agarre_neutro:     [['dorsal'], ['biceps', 'antebrazo']],
  dominadas_lastradas:         [['dorsal'], ['biceps', 'romboides', 'antebrazo']],
  jalon_al_pecho:              [['dorsal'], ['biceps', 'romboides']],
  front_pull_down:             [['dorsal'], ['biceps', 'romboides']],
  remo_barra:                  [['dorsal', 'romboides'], ['biceps', 'lumbar']],
  remo_barra_agarre_supino:    [['dorsal'], ['biceps', 'romboides']],
  remo_mancuerna:              [['dorsal', 'romboides'], ['biceps']],
  remo_mancuerna_a_una_mano:   [['dorsal'], ['biceps', 'romboides']],
  remo_polea_baja:             [['dorsal', 'romboides'], ['biceps']],
  face_pull:                   [['deltoides_post', 'romboides'], ['trapecio']],

  // ── Hombro ──
  // 27/09/2026: era [deltoides, deltoides_post]; es el haz lateral el que trabaja.
  elevaciones_laterales:       [['deltoides'], ['deltoides_post', 'trapecio']],
  press_arnold:                [['deltoides'], ['triceps', 'trapecio']],
  press_hombros:               [['deltoides'], ['triceps', 'trapecio']],
  press_hombros_mancuernas:    [['deltoides'], ['triceps', 'trapecio']],

  // ── Bíceps ──
  curl_barra_z:                [['biceps'], ['antebrazo']],
  curl_biceps:                 [['biceps'], ['antebrazo']],
  curl_biceps_barra:           [['biceps'], ['antebrazo']],
  curl_biceps_barra_z:         [['biceps'], ['antebrazo']],
  curl_biceps_mancuerna:       [['biceps'], ['antebrazo']],
  curl_biceps_maquina:         [['biceps'], []],
  curl_maquina:                [['biceps'], []],
  curl_concentrado:            [['biceps'], []],
  curl_martillo:               [['biceps', 'antebrazo'], []],
  curl_martillo_alternado:     [['biceps', 'antebrazo'], []],

  // ── Tríceps ──
  triceps:                     [['triceps'], []],
  triceps_cuerda:              [['triceps'], []],
  triceps_polea:               [['triceps'], []],
  triceps_polea_alta:          [['triceps'], []],
  triceps_polea_cuerda:        [['triceps'], []],
  triceps_sobre_cabeza:        [['triceps'], []],
  press_frances:               [['triceps'], []],
  press_frances_barra:         [['triceps'], []],

  // ── Cuádriceps / sentadillas y prensas ──
  belt_squat:                  [['cuadriceps', 'gluteo'], ['isquios']],
  hack_squat:                  [['cuadriceps'], ['gluteo']],
  sentadilla:                  [['cuadriceps', 'gluteo'], ['isquios', 'lumbar', 'abdominal']],
  sentadilla_barra:            [['cuadriceps', 'gluteo'], ['isquios', 'lumbar', 'abdominal']],
  sentadillas_libre:           [['cuadriceps', 'gluteo'], ['isquios', 'lumbar', 'abdominal']],
  sentadilla_bulgara:          [['cuadriceps', 'gluteo'], ['isquios', 'aductor']],
  sentadilla_goblet:           [['cuadriceps'], ['gluteo', 'abdominal']],
  sentadilla_hack:             [['cuadriceps'], ['gluteo']],
  v_squat:                     [['cuadriceps', 'gluteo'], ['isquios']],
  perfect_squat_machine:       [['cuadriceps', 'gluteo'], ['isquios']],
  prensa_45:                   [['cuadriceps', 'gluteo'], ['isquios']],
  linear_leg_press:            [['cuadriceps', 'gluteo'], ['isquios']],
  extension_piernas:           [['cuadriceps'], []],
  zancada:                     [['cuadriceps', 'gluteo'], ['isquios']],
  zancada_caminando:           [['cuadriceps', 'gluteo'], ['isquios']],
  zancada_kettlebell:          [['cuadriceps', 'gluteo'], ['isquios', 'abdominal']],
  step_up_con_mancuernas:      [['cuadriceps', 'gluteo'], ['isquios', 'gemelo']],

  // ── Glúteo / isquios / cadena posterior ──
  hip_thrust:                  [['gluteo'], ['isquios']],
  hip_thrust_con_barra:        [['gluteo'], ['isquios']],
  hip_thrust_maquina:          [['gluteo'], ['isquios']],
  hip_thrust_a_una_pierna:     [['gluteo'], ['isquios', 'abdominal']],
  puente_de_gluteo_a_una_pierna:[['gluteo'], ['isquios']],
  patada_de_gluteo_en_polea:   [['gluteo'], ['isquios']],
  extension_de_cadera:         [['gluteo'], ['isquios', 'lumbar']],
  peso_muerto:                 [['isquios', 'gluteo', 'lumbar'], ['trapecio', 'antebrazo', 'cuadriceps']],
  peso_muerto_rumano:          [['isquios', 'gluteo'], ['lumbar', 'antebrazo']],
  curl_femoral:                [['isquios'], ['gemelo']],
  curl_femoral_acostado:       [['isquios'], ['gemelo']],
  curl_femoral_tumbado:        [['isquios'], ['gemelo']],
  /* Isquiotibiales, 24/09/2026: los pidió Jhon (solo había los tres curl
     femorales, el peso muerto y el rumano). Reparto de músculos, criterio mío:
     - Los curl (sentado, de pie, fitball, nórdico) flexionan la rodilla: isquios
       de lleno y el gemelo ayuda; en fitball y nórdico sujetan glúteo y abdomen.
     - Buenos días y piernas rígidas bisagra de cadera: isquios arriba, con la
       lumbar trabajando de verdad en el buenos días. */
  curl_femoral_sentado:        [['isquios'], ['gemelo']],
  curl_femoral_de_pie:         [['isquios'], ['gemelo']],
  curl_femoral_con_fitball:    [['isquios'], ['gluteo', 'abdominal']],
  curl_nordico:                [['isquios'], ['gemelo', 'gluteo']],
  buenos_dias:                 [['isquios', 'lumbar'], ['gluteo', 'abdominal']],
  peso_muerto_piernas_rigidas: [['isquios', 'gluteo'], ['lumbar', 'antebrazo']],
  peso_muerto_rumano_con_mancuernas:[['isquios', 'gluteo'], ['lumbar', 'antebrazo']],

  // ── Abductores / aductores / gemelo ──
  abductores:                  [['abductor'], ['gluteo']],
  abductores_en_maquina:       [['abductor'], ['gluteo']],
  abductores_en_polea:         [['abductor'], ['gluteo']],
  abduccion_de_cadera:         [['abductor'], ['gluteo']],
  /* Aductores, 24/09/2026. Hasta hoy el músculo existía en la app pero NO tenía
     un solo ejercicio que lo trabajara como principal, así que ni salía en el
     selector de músculos. Lo vio Jhon. Los cuatro los eligió él; el reparto de
     músculos es criterio mío y se cambia en una línea:
     - Las dos máquinas de aislamiento van al aductor y a nada más.
     - En sumo, la apertura de piernas mete al aductor de lleno junto al glúteo,
       y el cuádriceps (sentadilla) o los femorales (peso muerto) acompañan. */
  aductores_en_maquina:        [['aductor'], []],
  aductores_en_polea:          [['aductor'], ['gluteo']],
  sentadilla_sumo:             [['gluteo', 'aductor'], ['cuadriceps', 'isquios']],
  peso_muerto_sumo:            [['gluteo', 'aductor'], ['isquios', 'cuadriceps', 'lumbar']],
  elevacion_de_gemelo_de_pie:  [['gemelo'], []],
  /* Tibial, 24/09/2026: tenía foto pero ningún ejercicio, así que no salía en
     el selector. Los pidió Jhon; los cuatro son el mismo gesto (subir la punta
     del pie), de pie contra la pared, en máquina, con banda o andando. Solo el
     andar de talones mete al gemelo, que sujeta el tobillo. */
  elevacion_de_puntas:         [['tibial'], []],
  tibial_en_maquina:           [['tibial'], []],
  dorsiflexion_con_banda:      [['tibial'], []],
  caminar_de_talones:          [['tibial'], ['gemelo']],
  /* Trapecio, 24/09/2026: tenía foto pero ningún ejercicio como principal, así
     que no salía en el selector. Los pidió Jhon.
     - Encogimientos: trapecio solo, y el antebrazo sujeta el peso.
     - Remo al mentón: trapecio y deltoides a la par, con el bíceps de apoyo.
     - Paseo del granjero: el trapecio aguanta los hombros abajo; agarre y
       abdomen trabajan de verdad. */
  encogimiento_de_hombros:     [['trapecio'], ['antebrazo']],
  encogimientos_con_barra:     [['trapecio'], ['antebrazo']],
  encogimientos_con_mancuernas:[['trapecio'], ['antebrazo']],
  remo_al_menton:              [['trapecio', 'deltoides'], ['biceps']],
  paseo_del_granjero:          [['trapecio', 'antebrazo'], ['abdominal', 'gluteo']],
  /* 27/09/2026, repaso del catálogo pedido por Jhon ("a ver si falta algún
     músculo, como pasó con los aductores"). Los 19 músculos tenían ejercicios,
     pero algunos muy pocos (deltoides posterior 1, lumbar 2, gemelo 1 de verdad,
     antebrazo 3) y faltaban básicos que la gente escribe: flexiones, press
     militar, remo en máquina, hiperextensiones, curl predicador… */
  flexiones:                   [['pectoral', 'triceps'], ['deltoides', 'abdominal']],
  press_pecho_en_maquina:      [['pectoral'], ['triceps', 'deltoides']],
  aperturas_con_mancuernas:    [['pectoral'], ['deltoides']],
  press_declinado:             [['pectoral'], ['triceps']],
  press_militar:               [['deltoides'], ['triceps', 'trapecio']],
  press_hombros_en_maquina:    [['deltoides'], ['triceps']],
  elevaciones_frontales:       [['deltoides'], ['pectoral']],
  elevaciones_laterales_en_polea: [['deltoides'], ['trapecio']],
  pajaros_con_mancuernas:      [['deltoides_post'], ['romboides', 'trapecio']],
  aperturas_inversas_en_maquina: [['deltoides_post'], ['romboides']],
  cruces_inversos_en_polea:    [['deltoides_post'], ['romboides']],
  remo_en_maquina:             [['dorsal', 'romboides'], ['biceps', 'deltoides_post']],
  remo_en_t:                   [['dorsal', 'romboides'], ['biceps', 'lumbar']],
  remo_invertido:              [['dorsal', 'romboides'], ['biceps', 'abdominal']],
  jalon_agarre_estrecho:       [['dorsal'], ['biceps']],
  hiperextensiones:            [['lumbar'], ['gluteo', 'isquios']],
  superman:                    [['lumbar'], ['gluteo']],
  curl_predicador:             [['biceps'], ['antebrazo']],
  curl_en_polea:               [['biceps'], ['antebrazo']],
  patada_de_triceps:           [['triceps'], []],
  press_banca_agarre_cerrado:  [['triceps', 'pectoral'], ['deltoides']],
  fondos_en_banco:             [['triceps'], ['pectoral', 'deltoides']],
  curl_de_muneca:              [['antebrazo'], []],
  curl_de_muneca_inverso:      [['antebrazo'], []],
  curl_invertido:              [['antebrazo', 'biceps'], []],
  // 21/12/2026: nombres que Jhon escribió entrenando y salían sin foto.
  abdominales: [['abdominal'], []],
  aductores: [['aductor'], []],
  apertura_superior_polea: [['pectoral'], ['deltoides']],
  copa_pectoral: [['pectoral'], ['deltoides']],
  curl_biceps_invertido: [['antebrazo', 'biceps'], []],
  deltoide: [['deltoides'], ['triceps']],
  patada_de_gluteo_en_maquina: [['gluteo'], ['isquios']],
  v_squat_hammer: [['cuadriceps', 'gluteo'], ['isquios']],
  v_squat_hammer_strength: [['cuadriceps', 'gluteo'], ['isquios']],
  elevacion_de_gemelo_sentado: [['gemelo'], []],
  gemelo_en_prensa:            [['gemelo'], []],
  elevacion_de_gemelo_en_maquina: [['gemelo'], []],
  rueda_abdominal:             [['abdominal'], ['oblicuo', 'dorsal']],
  lenador_en_polea:            [['oblicuo'], ['abdominal', 'deltoides']],
  sentadilla_frontal:          [['cuadriceps'], ['gluteo', 'abdominal']],
  sentadilla_en_smith:         [['cuadriceps', 'gluteo'], ['isquios']],
};
