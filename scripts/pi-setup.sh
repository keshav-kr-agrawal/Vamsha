#!/usr/bin/env bash
# Turns a Raspberry Pi (3B or newer, Raspberry Pi OS Bookworm or later) into the Vamsha Box. Run it on the Pi, online:
#   sudo bash pi-setup.sh
# Safe to run again: it updates the code and keeps the box, its codes and its backup Wi-Fi password.
# What it does: Node 22 (checked against nodejs.org's list), Vamsha as a service of its own user, a certificate made on
# this Pi, no swap (so a key in memory never reaches the card), and a backup Wi-Fi for when the phone's hotspot is off.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo: sudo bash $0"; exit 1; }
BRANCH="${VAMSHA_BRANCH:-claude/clever-mendel-ml6vo0}"; NODE="v22.24.0"; APP=/opt/vamsha; DATA=/var/lib/vamsha; TLS=/etc/vamsha
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
trap 'echo; echo "STOPPED at line $LINENO. Copy the lines above and send them to Claude."' ERR

case "$(dpkg --print-architecture)" in arm64) A=arm64;; armhf) A=armv7l;; *) echo "This is not a supported Raspberry Pi system."; exit 1;; esac
command -v nmcli >/dev/null || { echo "This needs Raspberry Pi OS Bookworm or later (NetworkManager)."; exit 1; }

say "1/6 Tools"
apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl xz-utils openssl avahi-daemon dnsmasq-base >/dev/null

say "2/6 Node $NODE"
if [ "$(/opt/node/bin/node --version 2>/dev/null || true)" != "$NODE" ]; then
  T=$(mktemp -d); F="node-$NODE-linux-$A.tar.xz"
  curl -fL --retry 4 --progress-bar "https://nodejs.org/dist/$NODE/$F" -o "$T/$F"; curl -fsSL --retry 4 "https://nodejs.org/dist/$NODE/SHASUMS256.txt" -o "$T/sums"
  (cd "$T" && grep " $F\$" sums | sha256sum -c -)
  rm -rf /opt/node.new; mkdir -p /opt/node.new; tar -xJf "$T/$F" -C /opt/node.new --strip-components=1; rm -rf /opt/node "$T"; mv /opt/node.new /opt/node
fi

say "3/6 Vamsha"
T=$(mktemp -d); curl -fL --retry 4 --progress-bar "https://codeload.github.com/keshav-kr-agrawal/Vamsha/tar.gz/refs/heads/$BRANCH" -o "$T/v.tgz"
rm -rf "$APP.new"; mkdir -p "$APP.new" "$T/x"; tar -xzf "$T/v.tgz" -C "$T/x" --strip-components=1
cp -r "$T/x/package.json" "$T/x/server.mjs" "$T/x/core" "$T/x/web" "$APP.new/"; mkdir -p "$APP.new/test" "$APP.new/bench"; cp -r "$T/x/test/fixtures" "$APP.new/test/"; cp "$T/x/bench/results.json" "$APP.new/bench/"
rm -rf "$APP" "$T"; mv "$APP.new" "$APP"; chmod -R a+rX "$APP"
id vamsha >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin vamsha
install -d -m 700 -o vamsha -g vamsha "$DATA"; install -d -m 750 -o root -g vamsha "$TLS"
[ -s "$TLS/cert.pem" ] || openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -keyout "$TLS/key.pem" -out "$TLS/cert.pem" -days 365 \
  -subj "/CN=vamsha.local" -addext "subjectAltName=DNS:vamsha.local,IP:10.42.0.1" -addext "basicConstraints=critical,CA:FALSE" 2>/dev/null
chown root:vamsha "$TLS"/*.pem; chmod 640 "$TLS"/*.pem

say "4/6 No swap, steady Wi-Fi"
systemctl disable --now dphys-swapfile >/dev/null 2>&1 || true
if [ -d /etc/rpi ] && dpkg -s rpi-swap >/dev/null 2>&1; then install -d /etc/rpi/swap.conf.d; printf '[Main]\nMechanism=none\n' > /etc/rpi/swap.conf.d/90-vamsha.conf; fi
swapoff -a || true
printf '[connection]\nwifi.powersave=2\n' > /etc/NetworkManager/conf.d/90-vamsha.conf
nmcli general reload conf >/dev/null 2>&1 || true
# If the hotspot drops, keep trying to rejoin it for ever (0), not just a few times.
WIFI=$(nmcli -g GENERAL.CONNECTION dev show wlan0 2>/dev/null || true)
if [ -n "$WIFI" ] && [ "$WIFI" != vamsha-own ]; then nmcli con modify "$WIFI" connection.autoconnect-retries 0 connection.autoconnect yes && echo "   will always rejoin: $WIFI" || echo "   (could not change '$WIFI'; carrying on)"; fi
raspi-config nonint do_wifi_country IN >/dev/null 2>&1 || true; rfkill unblock wifi 2>/dev/null || true

say "5/6 How fast can this board open the box?"
N=$(/opt/node/bin/node -e 'const {scryptSync}=require("crypto");let n=2**15;for(;;){const t=Date.now();scryptSync("x","saltsaltsaltsalt",32,{N:n,r:8,p:1,maxmem:2**28});const ms=Date.now()-t;console.error(`   key work ${n}: ${ms} ms`);if(ms<1500||n<=2**14)break;n/=2}console.log(n)')

cat > /etc/systemd/system/vamsha.service <<U
[Unit]
Description=Vamsha Box
After=network.target
[Service]
User=vamsha
WorkingDirectory=$APP
Environment=VAMSHA_BOX=1 PORT=443 VAMSHA_HTTP_PORT=80 VAMSHA_TLS=$TLS VAMSHA_BOX_FILE=$DATA/box.json VAMSHA_BOX_N=$N
ExecStart=/opt/node/bin/node --max-old-space-size=160 $APP/server.mjs
Restart=always
RestartSec=2
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATA
LimitCORE=0
[Install]
WantedBy=multi-user.target
U

# Backup Wi-Fi: if no known Wi-Fi is joined 45 s after power-on, the box makes its own.
if ! nmcli con show vamsha-own >/dev/null 2>&1; then
  P=$(LC_ALL=C tr -dc 'a-hjkmnp-z2-9' < <(head -c 4096 /dev/urandom) | cut -c1-10)
  nmcli con add type wifi ifname wlan0 con-name vamsha-own autoconnect no ssid "Vamsha Box" 802-11-wireless.mode ap 802-11-wireless.band bg ipv4.method shared ipv4.addresses 10.42.0.1/24 ipv6.method disabled wifi-sec.key-mgmt wpa-psk wifi-sec.psk "$P" >/dev/null
fi
cat > /usr/local/bin/vamsha-box <<'U'
#!/usr/bin/env bash
# vamsha-box: status | new | own-wifi | phone-wifi | net (used at power-on)
joined() { nmcli -g GENERAL.STATE dev show wlan0 2>/dev/null | grep -q '^100'; }
case "${1:-status}" in
  net) for _ in $(seq 45); do joined && exit 0; sleep 1; done; nmcli con up vamsha-own ;;
  own-wifi) echo "Switching. Join the Wi-Fi 'Vamsha Box', then open https://10.42.0.1/box"; nohup sh -c 'sleep 1; nmcli con up vamsha-own' >/dev/null 2>&1 & ;;
  phone-wifi) echo "Switching back to the phone's hotspot."; nohup sh -c 'sleep 1; nmcli con down vamsha-own; nmcli dev wifi rescan; sleep 4; nmcli dev connect wlan0' >/dev/null 2>&1 & ;;
  new) [ "$(id -u)" = 0 ] || { echo "Use sudo."; exit 1; }; read -rp "This deletes every case in the box and both codes. Type NEW to go on: " a; [ "$a" = NEW ] || exit 1; rm -f /var/lib/vamsha/box.json; systemctl restart vamsha; echo "A new, empty box. Each person chooses a code on their phone." ;;
  status)
    systemctl is-active --quiet vamsha && echo "Vamsha:   running" || echo "Vamsha:   NOT running (sudo journalctl -u vamsha -n 20)"
    echo "Wi-Fi:    $(nmcli -t -f NAME,DEVICE con show --active | awk -F: '$2=="wlan0"{print $1}')"
    IP=$(ip -4 -o addr show wlan0 | awk '{print $4}' | cut -d/ -f1 | head -1); echo "Phones:   https://$IP/box"; echo "Screen:   https://$IP/box?screen=1&lang=en"
    [ "$(id -u)" = 0 ] && echo "Backup:   Wi-Fi 'Vamsha Box', password $(nmcli -s -g 802-11-wireless-security.psk con show vamsha-own), then https://10.42.0.1/box"
    vcgencmd get_throttled 2>/dev/null | grep -q '=0x0$' && echo "Power:    good" || echo "Power:    WEAK at some point since power-on. Use a better cable or supply."
    [ -z "$(swapon --show 2>/dev/null)" ] && echo "Swap:     off" || echo "Swap:     ON until the next restart" ;;
  *) echo "vamsha-box status | new | own-wifi | phone-wifi" ;;
esac
U
chmod 755 /usr/local/bin/vamsha-box
cat > /etc/systemd/system/vamsha-net.service <<'U'
[Unit]
Description=Vamsha Box backup Wi-Fi
After=NetworkManager.service
Wants=NetworkManager.service
[Service]
Type=simple
ExecStart=/usr/local/bin/vamsha-box net
[Install]
WantedBy=multi-user.target
U

say "6/6 Starting"
systemctl daemon-reload; systemctl enable vamsha vamsha-net >/dev/null 2>&1; systemctl restart vamsha
for _ in $(seq 30); do curl -skf https://127.0.0.1/api/box/state >/dev/null && break; sleep 1; done
curl -skf https://127.0.0.1/api/box/state >/dev/null || { echo "Vamsha did not start:"; journalctl -u vamsha -n 20 --no-pager; exit 1; }
say "The Vamsha Box is ready"; vamsha-box status
