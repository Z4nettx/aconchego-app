import { Check, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Calendario } from '@/components/Calendario';
import { Campo } from '@/components/Campo';
import { CampoHorario } from '@/components/CampoHorario';
import { Texto } from '@/components/Texto';
import { horaCurta, mesDe, porExtenso } from '@/lib/datas';
import { espaco, modulos } from '@/theme/tokens';

import type { Consulta } from './agenda';

export type ValoresConsulta = Pick<Consulta, 'data' | 'hora' | 'com_quem' | 'local'>;

type Props = {
  hoje: string;
  /** Dia já escolhido no calendário, para consulta nova. */
  dataInicial?: string;
  inicial?: Consulta;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresConsulta) => void;
  aoCancelar: () => void;
};

const COR = modulos.remedios.cor;

/** Consulta numa tela só: com quem, local, dia e hora (RN-71, RN-76). */
export function FormConsulta({ hoje, dataInicial, inicial, enviando, erro, aoSalvar, aoCancelar }: Props) {
  const [comQuem, setComQuem] = useState(inicial?.com_quem ?? '');
  const [local, setLocal] = useState(inicial?.local ?? '');
  const [data, setData] = useState(inicial?.data ?? dataInicial ?? hoje);
  const [mes, setMes] = useState(mesDe(inicial?.data ?? dataInicial ?? hoje));
  const [hora, setHora] = useState(inicial ? horaCurta(inicial.hora) : '09:00');
  const [erroNome, setErroNome] = useState<string | null>(null);
  const refLocal = useRef<TextInputInstance>(null);

  const salvar = () => {
    if (!comQuem.trim()) return setErroNome('Escreva com quem é a consulta.');
    setErroNome(null);
    aoSalvar({ com_quem: comQuem.trim(), data, hora, local: local.trim() || null });
  };

  return (
    <View style={styles.form}>
      <Campo
        rotulo="Com quem é a consulta?"
        placeholder="Escreva o nome do médico aqui"
        ajuda="O nome do médico ou a especialidade. Por exemplo: Dr. Paulo, cardiologista."
        value={comQuem}
        onChangeText={setComQuem}
        maxLength={80}
        erro={erroNome}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => refLocal.current?.focus()}
      />
      <Campo
        ref={refLocal}
        rotulo="Onde? (opcional)"
        placeholder="Escreva o nome da clínica aqui"
        ajuda="O nome da clínica ou o endereço."
        value={local}
        onChangeText={setLocal}
        maxLength={120}
        returnKeyType="done"
      />
      <View style={styles.grupo}>
        <Texto variante="destaque">Que horas?</Texto>
        <View style={styles.linha}>
          <CampoHorario rotulo="Horário da consulta" valor={hora} aoMudar={setHora} cor={COR} />
        </View>
      </View>
      <View style={styles.grupo}>
        <Texto variante="destaque">Que dia?</Texto>
        <Calendario mes={mes} aoMudarMes={setMes} selecionado={data} aoEscolher={setData} hoje={hoje} cor={COR} />
        <Texto style={{ color: COR }}>Dia escolhido: {porExtenso(data)}</Texto>
      </View>
      <Aviso texto={erro} />
      <BotaoGrande label={enviando ? 'Salvando...' : 'Salvar esta consulta'} Icone={Check} desabilitado={enviando} onPress={salvar} />
      <BotaoGrande label="Cancelar e voltar" Icone={X} variante="secundario" onPress={aoCancelar} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: espaco.grande },
  grupo: { gap: espaco.pequeno },
  linha: { flexDirection: 'row' },
});
