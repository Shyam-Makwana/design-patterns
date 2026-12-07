import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

type Source = 'india' | 'sky';

const SOURCES: Record<Source, { name: string; api: string }> = {
  india: { name: 'IndiaWeather', api: 'temperature(), humidity() in °C' },
  sky: { name: 'SkyGlobal', api: 'fetchReport() in °F' },
};

function Demo() {
  const [source, setSource] = useState<Source>('sky');
  const [adapter, setAdapter] = useState(true);
  const [tick, setTick] = useState(0);
  const [ok, setOk] = useState<boolean | null>(null);
  const [shown, setShown] = useState('No forecast yet');
  const log = useLog();

  const broadcast = () => {
    setTick((t) => t + 1);
    const c = Math.round((24 + Math.random() * 12) * 10) / 10;
    const h = Math.round(50 + Math.random() * 40);
    const s = SOURCES[source];
    log.push('NewsChannel calls getTemperature() and getHumidity()', 'idle');
    if (!adapter) {
      setOk(false);
      setShown('Broadcast failed');
      log.push(`Error: ${s.name} has no getTemperature(). It only offers ${s.api}.`, 'bad');
      return;
    }
    if (source === 'sky') {
      const f = Math.round((c * 9 / 5 + 32) * 10) / 10;
      log.push(`Adapter calls fetchReport() and gets ${f}°F`, 'active');
      log.push(`Adapter converts ${f}°F to ${c}°C`, 'active');
    } else {
      log.push('Adapter renames the calls to temperature() and humidity()', 'active');
    }
    setOk(true);
    setShown(`${c}°C, humidity ${h}%`);
    log.push(`On air: ${c}°C, humidity ${h}%`, 'ok');
  };

  return (
    <Stage>
      <Row>
        <Node title="NewsChannel" tone={ok === null ? 'idle' : ok ? 'ok' : 'bad'} pulse={tick} small>
          Expects getTemperature()
          <br />
          {shown}
        </Node>
        <Arrow label="calls" />
        {adapter && (
          <>
            <Node title={`${SOURCES[source].name}Adapter`} tone="active" pulse={tick} small>Translates the calls</Node>
            <Arrow />
          </>
        )}
        <Node title={SOURCES[source].name} pulse={adapter ? tick : undefined} small>{SOURCES[source].api}</Node>
      </Row>
      <Controls>
        <Btn primary onClick={broadcast}>Broadcast weather</Btn>
        <Choice label="Weather service" value={source} options={[{ value: 'india', label: 'IndiaWeather' }, { value: 'sky', label: 'SkyGlobal' }]} onChange={setSource} />
        <Toggle label="Use adapter" on={adapter} onChange={setAdapter} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Wrapper', 'Translator'],
  intent: 'Make a class with the wrong interface usable by code that expects a different one.',
  problem: 'Your news channel app expects getTemperature() in Celsius. The best weather provider gives you fetchReport() in Fahrenheit, and you cannot change its code. Sprinkling conversions all over the app makes every screen depend on that one vendor.',
  solution: 'Write a small adapter class that implements the interface your app expects. Inside, it calls the vendor in the vendor\'s own way and converts the result. The rest of the app never sees the vendor.',
  analogy: 'A travel plug adapter. Your Indian charger stays the same, the wall socket in London stays the same, and the little adapter in between makes them fit.',
  useWhen: [
    'You want to use an existing class but its methods do not match what your code expects',
    'You are plugging in a third party library or an old legacy module you cannot edit',
    'You want to swap vendors later without touching the calling code',
  ],
  avoidWhen: [
    'You own both sides and can simply change the interface',
    'The adapter would need to fake behavior the wrapped class truly cannot do',
  ],
  inTheWild: ['Arrays.asList in Java, which shows an array as a List', 'InputStreamReader, which turns a byte stream into a character reader', 'Database drivers behind JDBC or Python DB API', 'Axios adapters for XHR in browsers and http in Node.js'],
  related: ['facade', 'decorator', 'proxy', 'bridge'],
  scenarios: [
    'Your app logs with log(level, message), but a new analytics SDK only accepts track(eventName, props). You write one class so the app keeps calling log and the SDK gets track.',
    'A legacy payment library returns amounts in paise as strings, while your checkout code expects a number in rupees from a charge() method. You wrap the library so it fits.',
  ],
  demoHint: 'Broadcast with the adapter on, then turn it off and see the channel break. Switch to SkyGlobal to watch the adapter convert Fahrenheit.',
  Demo,
  code: {
    ts: `interface WeatherSource {
  getTemperature(): number; // Celsius
  getHumidity(): number;
}

// Vendor class we cannot change
class SkyGlobalApi {
  fetchReport() {
    return { tempF: 88.7, humidityPct: 68 };
  }
}

class SkyGlobalAdapter implements WeatherSource {
  constructor(private api: SkyGlobalApi) {}

  getTemperature() {
    const f = this.api.fetchReport().tempF;
    return Math.round(((f - 32) * 5) / 9);
  }

  getHumidity() {
    return this.api.fetchReport().humidityPct;
  }
}

class NewsChannel {
  constructor(private weather: WeatherSource) {}

  broadcast() {
    console.log("Temperature:", this.weather.getTemperature(), "C");
    console.log("Humidity:", this.weather.getHumidity(), "%");
  }
}

new NewsChannel(new SkyGlobalAdapter(new SkyGlobalApi())).broadcast();`,
    java: `interface WeatherReport {
    float getTemperature(); // Celsius
    float getHumidity();
}

// Existing service with a different shape
class WeatherService {
    float temperatureF() { return 88.7f; }
    float humidity()     { return 65.8f; }
}

class WeatherServiceAdapter implements WeatherReport {
    private final WeatherService service;

    WeatherServiceAdapter(WeatherService service) {
        this.service = service;
    }

    @Override
    public float getTemperature() {
        return (service.temperatureF() - 32) * 5 / 9;
    }

    @Override
    public float getHumidity() {
        return service.humidity();
    }
}

public class NewsChannel {
    public static void main(String[] args) {
        WeatherReport weather = new WeatherServiceAdapter(new WeatherService());
        System.out.printf("Temperature = %.1f C%n", weather.getTemperature());
        System.out.printf("Humidity = %.1f%%%n", weather.getHumidity());
    }
}`,
  },
};

export default content;
