# The Vamsha Box: setup and stage guide

A Raspberry Pi that carries a café's cases, encrypted. It opens only when two people each enter their code.

## 1. Set up the Pi (needs internet)
1. In Raspberry Pi Imager choose **Raspberry Pi 3**, then **Raspberry Pi OS Lite (64-bit)**. In the customisation screens set:
   - Hostname: `vamsha`
   - Username: `pi`, and a password you will remember
   - Wi-Fi: your phone hotspot's exact name and password, country India
   - Remote access: SSH on, with password
2. Turn the hotspot on. Android: set the band to **2.4 GHz**. iPhone: turn on **Maximize Compatibility**. The Pi 3B can't see 5 GHz.
3. Put the card in, power the Pi, and wait a few minutes for the first start. Connect the laptop to the same hotspot.
4. On the laptop, log in to the Pi. If the name isn't found, use the Pi's address from the phone's list of connected devices.
   ```bash
   ssh pi@vamsha.local
   ```
5. On the Pi, download the installer:
   ```bash
   curl -fsSLO https://raw.githubusercontent.com/keshav-kr-agrawal/Vamsha/claude/clever-mendel-ml6vo0/scripts/pi-setup.sh
   ```
6. Run it. It ends with "The Vamsha Box is ready" and the addresses to open.
   ```bash
   sudo bash pi-setup.sh
   ```
7. Restart once, to prove it starts by itself.
   ```bash
   sudo reboot
   ```

To see the addresses, the backup Wi-Fi password and whether the power supply is good:
```bash
sudo vamsha-box status
```

## 2. Set up the phones and the laptop
1. Each phone opens the **Phones** address. It warns about the certificate once, because the box made its own.
   Chrome: Advanced, then Proceed. Safari: Show Details, then visit this website.
2. One phone taps **Meena**, the other **Ravi**. Each chooses a 6-digit code and types it twice.
   Write both down. A forgotten code can't be recovered.
3. Both enter their codes once more, to check that the box opens. Then press **Lock the box**.
4. The laptop opens the **Screen** address, full screen (F11).

**Lock is also the reset.** After every run press it, and the next run starts the same way. If a code is forgotten, this deletes the box and starts again:
```bash
sudo vamsha-box new
```

## 3. On stage (60 seconds)
| Do | Say |
|---|---|
| Hold up the Pi | "This is a café's land cases, ready for a village with no internet." |
| Point at the big screen | "If someone steals it, this is what they get." |
| Meena enters her code | "Meena runs the café. Her code is in. Still locked." |
| Ravi enters his code | "Ravi is the second person. Now it opens, and only on these two phones." |
| Show the family on the phone | "One family, their land, and the next thing to do." |
| Press Lock | "Locked. The key is gone from the box." |

## 4. Before you walk on
- [ ] Hotspot on, 2.4 GHz, and never turned off again: its address can change.
- [ ] Pi on for at least 10 minutes. `vamsha-box status` says **Power: good**.
- [ ] Both phones on the code page. Screen lock off, Do Not Disturb on.
- [ ] Laptop: café desk in one tab, big screen in the next.
- [ ] The box is locked.
- [ ] A phone video of a good run is on the laptop.
- [ ] Three clean runs with a timer.

## 5. If something goes wrong
| What you see | Do this |
|---|---|
| "Those two codes did not open it" | Both enter again. After three wrong tries it makes you wait a few seconds. |
| "The box is not answering" | Check that the phone is still on the hotspot. Off stage, restart the Pi. |
| The hotspot won't work with the Pi | Restart the Pi with the hotspot off. After about a minute it makes its own Wi-Fi, "Vamsha Box". Join it and open `https://10.42.0.1/box`. The laptop has no internet there. |
| Nothing after 5 seconds on stage | "Here is the same box this morning." Play the video. |

## 6. If the jury asks
| Question | Answer |
|---|---|
| Your deck said no Raspberry Pi. | "We rejected it for reading papers and catching fraud. That still holds. This is a different job: carrying cases safely." |
| What if it's stolen? | "They get scrambled text. The key is not in the box. It needs both people's codes." |
| What encryption? | "AES-256-GCM. The key is worked out from both codes with scrypt and stays only in memory." |
| Is a 6-digit code enough? | "For this demo. A real box needs longer codes and a security chip that limits guesses." |
| Can one person type both? | "If they know both, yes. The rule is that nobody shares a code." |
| What if one person forgets? | "Today, that copy can't be opened. Recovery is on our list." |
| Why the certificate warning? | "The box made its own certificate, so it works with no internet. A real product would ship with a trusted one." |
| Does everything work offline? | "Collecting and viewing cases does. The government record is checked once we're back online." |

**Not built yet:** security chip, battery and clock, automatic sync, code recovery, encryption of the whole card, an outside security test.
