import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type RemoteKind = 'basic' | 'smart';
type DeviceKind = 'tv' | 'radio' | 'speaker';

const REMOTES: Record<RemoteKind, string> = { basic: 'BasicRemote', smart: 'SmartRemote' };
const DEVICES: Record<DeviceKind, string> = { tv: 'TV', radio: 'Radio', speaker: 'Speaker' };

function Demo() {
  const [remote, setRemote] = useState<RemoteKind>('basic');
  const [device, setDevice] = useState<DeviceKind>('tv');
  const [on, setOn] = useState(false);
  const [volume, setVolume] = useState(30);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const pickDevice = (d: DeviceKind) => {
    setDevice(d);
    setOn(false);
    setVolume(30);
    log.push(`Remote now holds a ${DEVICES[d]}. The remote class did not change.`, 'warn');
  };

  const press = (button: string, call: string, apply: () => void) => {
    setTick((t) => t + 1);
    apply();
    log.push(`${REMOTES[remote]}.${button}() calls device.${call} on the ${DEVICES[device]}`, 'ok');
  };

  const setVol = (v: number) => {
    const next = Math.max(0, Math.min(100, v));
    press(v > volume ? 'volumeUp' : v === 0 ? 'mute' : 'volumeDown', `setVolume(${next})`, () => setVolume(next));
  };

  return (
    <Stage>
      <Row>
        <Node title={`Abstraction: ${REMOTES[remote]}`} tone="active" pulse={tick}>
          {remote === 'basic' ? 'Power, volume' : 'Power, volume, mute'}
        </Node>
        <Arrow label="has a" />
        <Node title={`Implementation: ${DEVICES[device]}`} tone={on ? 'ok' : 'idle'} pulse={tick}>
          {on ? `On, volume ${volume}` : 'Off'}
        </Node>
      </Row>
      <Row wrap>
        <Node title="With a bridge" tone="ok" small>2 remotes + 3 devices = 5 classes</Node>
        <Node title="With inheritance only" tone="warn" small>2 × 3 = 6 classes, and it grows fast</Node>
      </Row>
      <Controls>
        <Choice label="Remote" value={remote} options={[{ value: 'basic', label: 'Basic' }, { value: 'smart', label: 'Smart' }]} onChange={setRemote} />
        <Choice label="Device" value={device} options={[{ value: 'tv', label: 'TV' }, { value: 'radio', label: 'Radio' }, { value: 'speaker', label: 'Speaker' }]} onChange={pickDevice} />
      </Controls>
      <Controls>
        <Btn primary onClick={() => press('togglePower', `setPower(${!on})`, () => setOn(!on))}>Power</Btn>
        <Btn onClick={() => setVol(volume + 10)} disabled={!on}>Volume up</Btn>
        <Btn onClick={() => setVol(volume - 10)} disabled={!on}>Volume down</Btn>
        {remote === 'smart' && <Btn onClick={() => setVol(0)} disabled={!on}>Mute</Btn>}
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Handle and Body'],
  intent: 'Split a class into two separate hierarchies, what it is and how it works, so each can grow on its own.',
  problem: 'You have a basic remote and a smart remote, and they must work with a TV, a radio and a speaker. With plain inheritance you end up with BasicTvRemote, SmartRadioRemote and so on. Every new device or remote multiplies the number of classes.',
  solution: 'Keep remotes in one hierarchy and devices in another. A remote holds a reference to a device interface and only calls its methods. Now you add a new device or a new remote by writing one class, and any remote works with any device.',
  analogy: 'A switchboard in your home. The same switch can control a fan, a light or a geyser. Switch makers and appliance makers never need to know about each other, only the wiring standard.',
  useWhen: [
    'A class varies in two independent ways and the combinations keep growing',
    'You want to pick or swap the implementation at run time',
    'Two teams should be able to extend each side without touching the other',
  ],
  avoidWhen: [
    'There is only one implementation and no sign of a second',
    'The two sides are tightly linked and always change together',
  ],
  inTheWild: ['JDBC, where your code talks to the Driver interface and each database ships its own driver', 'SLF4J, where one logging API sits on top of Logback or Log4j', 'Java AWT, where components draw through platform specific peers', 'Device drivers, where the OS talks to hardware through a common driver interface'],
  related: ['adapter', 'strategy', 'abstract-factory'],
  scenarios: [
    'A drawing app has Circle and Square shapes, and each must render with either a vector engine or a raster engine. You want to add a PDF engine later without creating a new subclass for every shape.',
    'Your notification system has Alert and Reminder message types, each sent through Email, SMS or WhatsApp. You want message types and channels to grow independently instead of writing a class for every pair.',
  ],
  demoHint: 'Pick a remote and a device, press some buttons, then switch the device. The same remote keeps working.',
  Demo,
  code: {
    ts: `interface Device {
  isOn(): boolean;
  setPower(on: boolean): void;
  getVolume(): number;
  setVolume(v: number): void;
}

class Tv implements Device {
  private on = false;
  private volume = 30;
  isOn() { return this.on; }
  setPower(on: boolean) { this.on = on; console.log("TV power", on); }
  getVolume() { return this.volume; }
  setVolume(v: number) { this.volume = Math.max(0, Math.min(100, v)); console.log("TV volume", this.volume); }
}

class Remote {
  constructor(protected device: Device) {}
  togglePower() { this.device.setPower(!this.device.isOn()); }
  volumeUp() { this.device.setVolume(this.device.getVolume() + 10); }
}

class SmartRemote extends Remote {
  mute() { this.device.setVolume(0); }
}

const remote = new SmartRemote(new Tv());
remote.togglePower();
remote.volumeUp();
remote.mute();`,
    java: `interface Device {
    boolean isOn();
    void setPower(boolean on);
    int getVolume();
    void setVolume(int volume);
}

class Radio implements Device {
    private boolean on;
    private int volume = 30;

    public boolean isOn() { return on; }
    public void setPower(boolean on) { this.on = on; System.out.println("Radio power " + on); }
    public int getVolume() { return volume; }
    public void setVolume(int v) {
        volume = Math.max(0, Math.min(100, v));
        System.out.println("Radio volume " + volume);
    }
}

class Remote {
    protected final Device device;
    Remote(Device device) { this.device = device; }

    void togglePower() { device.setPower(!device.isOn()); }
    void volumeUp()    { device.setVolume(device.getVolume() + 10); }
}

class SmartRemote extends Remote {
    SmartRemote(Device device) { super(device); }
    void mute() { device.setVolume(0); }
}

public class Main {
    public static void main(String[] args) {
        SmartRemote remote = new SmartRemote(new Radio());
        remote.togglePower();
        remote.volumeUp();
        remote.mute();
    }
}`,
  },
};

export default content;
