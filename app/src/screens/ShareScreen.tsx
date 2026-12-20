import React, { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import Calendar from '../components/Calendar';
import { Btn, Card, Field, H, P } from '../components/ui';
import { dayInfo, PHASE_LABEL } from '../cycle';
import { diffDays, pretty, today } from '../date';
import { decode, encode, makeSnapshot } from '../share';
import { useStore } from '../store';
import { C } from '../theme';

export default function ShareScreen() {
  const { data, update, partnerModel, setPartner } = useStore();
  const [code, setCode] = useState('');

  const sendCode = async () => {
    const c = encode(makeSnapshot(data));
    await Share.share({
      message: `모먼트리듬 주기 공유 코드예요. 모먼트리듬 앱 > 공유 탭에 붙여넣어 주세요.\n\n${c}`,
    });
  };

  const importCode = () => {
    const snap = decode(code);
    if (!snap) {
      Alert.alert('코드를 읽지 못했어요', 'YUNSEUL1: 로 시작하는 코드 전체를 붙여넣어 주세요.');
      return;
    }
    setPartner(snap);
    setCode('');
  };

  const p = data.partner;
  const t = today();
  const pInfo = partnerModel ? dayInfo(partnerModel, t) : undefined;

  return (
    <ScrollView contentContainerStyle={st.wrap}>
      <Card>
        <H>내 주기 보내기</H>
        <P dim>
          공유 코드를 메시지로 보내면, 연인이 모먼트리듬 앱에서 내 생리일·예상일·가임기를 볼 수 있어요.
          메모는 공유되지 않고, 증상과 ♥는 켠 것만 공유돼요.
        </P>
        <View style={st.switchRow}>
          <P>증상도 함께 공유</P>
          <Switch value={data.shareSymptoms} onValueChange={(v) => update((d) => ({ ...d, shareSymptoms: v }))}
            trackColor={{ true: C.water }} />
        </View>
        <View style={st.switchRow}>
          <P>♥ 기록도 함께 공유</P>
          <Switch value={data.shareHearts} onValueChange={(v) => update((d) => ({ ...d, shareHearts: v }))}
            trackColor={{ true: C.water }} />
        </View>
        <Btn title="공유 코드 보내기" onPress={sendCode} />
        <P dim>지금 버전은 자동 동기화가 아니라서, 기록이 바뀌면 코드를 다시 보내야 해요.</P>
      </Card>

      <Card>
        <H>연인의 주기 받기</H>
        <Field label="받은 공유 코드" placeholder="YUNSEUL1:..." value={code} onChangeText={setCode} multiline />
        <Btn title="불러오기" kind="ghost" onPress={importCode} />
      </Card>

      {p && partnerModel && pInfo && (
        <>
          <Card style={{ backgroundColor: C.waterSoft }}>
            <H>{p.name}님의 오늘</H>
            <P>{PHASE_LABEL[pInfo.phase]}</P>
            {partnerModel.nextStart && p.mode === 'natural' && (
              <P dim>다음 생리 예정 {pretty(partnerModel.nextStart)} (D-{Math.max(0, diffDays(t, partnerModel.nextStart))}, 추정)</P>
            )}
            {pInfo.pms && <P dim>PMS 시기일 수 있어요. 따뜻한 말 한마디 어때요?</P>}
            <P dim>{pretty(p.createdAt)}에 받은 코드 기준이에요.</P>
          </Card>
          <Calendar model={partnerModel} symptomDates={p.symptoms} heartDates={p.hearts} hideGlint={data.settings.hideGlint} />
          <View style={{ height: 12 }} />
          <Btn title="연인 주기 지우기" kind="danger" onPress={() => setPartner(undefined)} />
        </>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
});
