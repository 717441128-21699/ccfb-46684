import { describe, expect, it } from 'vitest';
import { parseSyllable } from '../braille/syllable';
import { shouldMarkTone, CONFUSABLE_SYLLABLES } from '../braille/tone';
import {
  CAPITAL_SIGN,
  DIGIT_DOTS,
  FINAL_DOTS,
  INITIAL_DOTS,
  LOWER_LETTER_SIGN,
  NUMBER_SIGN,
  TONE_DOTS,
} from '../braille/tables';

describe('拼音音节解析', () => {
  it('拆出声母、韵方、声调', () => {
    expect(parseSyllable('zhang3')).toMatchObject({ initial: 'zh', final: 'ang', tone: 3 });
    expect(parseSyllable('lü4'.replace('ü', 'v'))).toMatchObject({ initial: 'l', final: 'v', tone: 4 });
  });

  it('j q x 后 u 还原为 ü', () => {
    expect(parseSyllable('ju4').final).toBe('v');
    expect(parseSyllable('quan2').final).toBe('van');
    expect(parseSyllable('xue2').final).toBe('ve');
  });

  it('y/w 零声母还原到韵方', () => {
    expect(parseSyllable('yi1')).toMatchObject({ initial: '', final: 'i' });
    expect(parseSyllable('wu4')).toMatchObject({ initial: '', final: 'u' });
    expect(parseSyllable('yu3')).toMatchObject({ initial: '', final: 'v' });
    expect(parseSyllable('you3').final).toBe('iou');
    expect(parseSyllable('wei2').final).toBe('uei');
  });

  it('zh ch sh r z c s + i 省韵母，声母自成音节', () => {
    expect(parseSyllable('shi4')).toMatchObject({ initial: 'sh', final: '' });
    expect(parseSyllable('zi4')).toMatchObject({ initial: 'z', final: '' });
    expect(parseSyllable('ri4').final).toBe('');
  });

  it('iu/ui/un 复元音标写还原', () => {
    expect(parseSyllable('liu4').final).toBe('iou');
    expect(parseSyllable('shui3').final).toBe('uei');
    expect(parseSyllable('lun2').final).toBe('uen');
  });
});

describe('点位表完整性', () => {
  it('21 个声母（含 j q x）全部有点位', () => {
    for (const ini of ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's']) {
      expect(INITIAL_DOTS[ini], `声母 ${ini}`).toBeDefined();
    }
    // j/q/x 与 g/k/h 同形
    expect(INITIAL_DOTS.j).toEqual(INITIAL_DOTS.g);
    expect(INITIAL_DOTS.q).toEqual(INITIAL_DOTS.k);
    expect(INITIAL_DOTS.x).toEqual(INITIAL_DOTS.h);
  });

  it('韵方表覆盖解析器可能产出的全部韵键', () => {
    const finals = [
      'a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'i', 'ia', 'ie',
      'iao', 'iou', 'ian', 'in', 'iang', 'ing', 'iong', 'u', 'ua', 'uo', 'uai', 'uei', 'uan',
      'uen', 'uang', 'ueng', 'v', 've', 'van', 'vn', 'er',
    ];
    for (const f of finals) expect(FINAL_DOTS[f], `韵母 ${f}`).toBeDefined();
  });

  it('数号为 3456，数字 1-0 用 a-j 点位', () => {
    expect(NUMBER_SIGN).toEqual([3, 4, 5, 6]);
    expect(DIGIT_DOTS['1']).toEqual([1]);
    expect(DIGIT_DOTS['0']).toEqual([2, 4, 5]);
  });

  it('大写号 6 点、小写号 56 点', () => {
    expect(CAPITAL_SIGN).toEqual([6]);
    expect(LOWER_LETTER_SIGN).toEqual([5, 6]);
  });

  it('四个声调符点位正确，轻声不标', () => {
    expect(TONE_DOTS[1]).toEqual([1]);
    expect(TONE_DOTS[2]).toEqual([2]);
    expect(TONE_DOTS[3]).toEqual([3]);
    expect(TONE_DOTS[4]).toEqual([2, 3]);
    expect(TONE_DOTS[0]).toBeUndefined();
  });
});

describe('2018 声调省写通则', () => {
  const mark = (pinyin: string, extra?: { confusable?: boolean; manual?: boolean }) =>
    shouldMarkTone({
      parsed: parseSyllable(pinyin),
      mode: '2018',
      confusable: extra?.confusable ?? false,
      manual: extra?.manual,
    });

  it('f 声母省阴平（第一声）', () => {
    expect(mark('feng1')).toBe(false);
    expect(mark('feng3')).toBe(true);
  });

  it('p m t n h q ch r c 省阳平（第二声），tóu 例外保留', () => {
    expect(mark('ming2')).toBe(false); // m
    expect(mark('tian2')).toBe(false); // t
    expect(mark('tou2')).toBe(true); // 例外
    expect(mark('tian1')).toBe(true);
  });

  it('b d l g k j x zh sh z s 省去声（第四声），lè zì 例外', () => {
    expect(mark('xiao4')).toBe(false); // x
    expect(mark('zai4', { confusable: true })).toBe(true); // 易混保留
    expect(mark('le4')).toBe(true); // 例外
    expect(mark('zi4')).toBe(true); // 例外
    expect(mark('xiao1')).toBe(true); // 非第四声正常标
  });

  it('零声母省第四声，特殊音节 wǒ/yě/yǒu 省第三声、yī 省第一声、ér 省第二声', () => {
    expect(mark('yu3')).toBe(true);
    expect(mark('yu4')).toBe(false);
    expect(mark('wo3')).toBe(false);
    expect(mark('ye3')).toBe(false);
    expect(mark('you3')).toBe(false);
    expect(mark('yi1')).toBe(false);
    expect(mark('er2')).toBe(false);
    expect(mark('e4')).toBe(true); // è 保留
  });

  it('轻声永不标调', () => {
    expect(mark('de0')).toBe(false);
    expect(mark('le0')).toBe(false);
  });

  it('易混音节强制保留，人工修正优先级最高', () => {
    expect(CONFUSABLE_SYLLABLES.has('zai4')).toBe(true);
    expect(mark('zai4', { confusable: true })).toBe(true);
    expect(mark('feng1', { manual: true })).toBe(true); // 本应省，人工强制标
    expect(mark('tian1', { manual: false })).toBe(false); // 本应标，人工强制省
  });

  it('旧现行盲文模式默认全省（仅易混/人工保留）', () => {
    const legacy = (pinyin: string) =>
      shouldMarkTone({ parsed: parseSyllable(pinyin), mode: 'legacy', confusable: false });
    expect(legacy('tian1')).toBe(false);
    expect(legacy('shi4')).toBe(false);
  });
});
