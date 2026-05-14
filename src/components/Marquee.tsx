const CLIENTS = [
  'The New Yorker', 'MONOCLE', 'Apartamento', 'Aperture',
  'Rapha', 'A24', 'Wallpaper*', 'Kinfolk', 'Cereal', 'Foam Magazine',
];

function Row({ id }: { id: string }) {
  return (
    <span key={id}>
      {CLIENTS.map((item, i) => (
        <span key={i}>
          {item}
          <span className="dot" />
        </span>
      ))}
    </span>
  );
}

export function Marquee() {
  return (
    <div className="marquee">
      <div className="marquee__track">
        <Row id="a" />
        <Row id="b" />
      </div>
    </div>
  );
}
