import { TdmDifferentialItem } from '../types';

export const TDM_DIFFERENTIAL_CONDITIONS: TdmDifferentialItem[] = [
  {
    id: 'transtorno_depressivo_persistente',
    title: 'Transtorno Depressivo Persistente (Distimia)',
    category: 'humor',
    description: 'Humor deprimido na maior parte do dia por pelo menos 2 anos, sem período livre de sintomas superior a 2 meses.',
    keyQuestions: 'Há quanto tempo o humor deprimido persiste de forma contínua? Houve períodos eutímicos > 2 meses nos últimos 2 anos?',
    status: 'nao_investigado',
    notes: ''
  },
  {
    id: 'luto_e_adaptacao',
    title: 'Luto Normal / Prolongado e Transtorno de Adaptação',
    category: 'humor',
    description: 'Reações proporcionais ou vinculadas temporalmente a perda significativa ou estressor identificável (≤ 3 meses do estressor).',
    keyQuestions: 'Os sintomas concentram-se em ondas associadas à perda/estressor, com preservação da autoestima global, ou há anedonia/inutilidade pervasivas?',
    status: 'nao_investigado',
    notes: ''
  },
  {
    id: 'ansiedade_tept',
    title: 'Transtornos de Ansiedade (TAG, Pânico, Fobia Social) e TEPT',
    category: 'psiquiatrico',
    description: 'Sobreposição frequente com fadiga, insônia, irritabilidade, dificuldade de concentração e evitação; alta comorbidade com TDM.',
    keyQuestions: 'A preocupação excessiva, hipervigilância ou revivência traumática antecedeu o rebaixamento do humor ou coexiste como comorbidade?',
    status: 'nao_investigado',
    notes: ''
  },
  {
    id: 'condicoes_psicoticas',
    title: 'Transtornos Psicóticos (Esquizofrenia, Esquizoafetivo, Delirante)',
    category: 'psiquiatrico',
    description: 'Sintomas negativos (avolição, embotamento afetivo) podem simular depressão; verificar delírios/alucinações fora de episódios de humor.',
    keyQuestions: 'Ocorreram delírios ou alucinações por ≥ 2 semanas na ausência de um episódio maior de humor?',
    status: 'nao_investigado',
    notes: ''
  },
  {
    id: 'substancias_medicamentos',
    title: 'Efeitos de Substâncias ou Medicamentos',
    category: 'medico_substancia',
    description: 'Álcool, cannabis, estimulantes (abstinência), corticoides, betabloqueadores, isotretinoína, anticoncepcionais hormonais, entre outros.',
    keyQuestions: 'O início ou agravamento dos sintomas coincidiu com uso, ajuste de dose ou abstinência de substâncias ou medicações?',
    status: 'nao_investigado',
    notes: ''
  },
  {
    id: 'sono_e_condicoes_medicas',
    title: 'Distúrbios do Sono e Condições Médicas Gerais',
    category: 'medico_substancia',
    description: 'Hipotireoidismo, apneia obstrutiva do sono, anemia, deficiência de B12/vitamina D, dor crônica, doenças autoimunes ou neurológicas.',
    keyQuestions: 'Há sinais clínicos que justifiquem investigação médica orientada (ex.: fadiga desproporcional, ganho de peso, ronco/apneia, dor crônica)?',
    status: 'nao_investigado',
    notes: ''
  },
  {
    id: 'reprodutivo_periparto_tdpm',
    title: 'Fatores Reprodutivos (Gestação, Pós-parto, Ciclo Menstrual / TDPM)',
    category: 'reprodutivo',
    description: 'Sintomas depressivos restritos à fase lútea (TDPM) ou com início durante a gestação / até 4 semanas pós-parto (especificador periparto).',
    keyQuestions: 'Existe relação temporal cíclica com o período pré-menstrual, gestação recente, puerpério ou perimenopausa?',
    status: 'nao_investigado',
    notes: ''
  }
];
