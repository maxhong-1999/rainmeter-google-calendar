# Google Calendar for Rainmeter

[한국어 안내](README.ko.md)

The [project homepage](https://maxhong-1999.github.io/rainmeter-google-calendar/) explains the app, privacy practices and use conditions. (프로그램 홈페이지에서 소개와 개인정보처리방침, 이용 안내를 확인할 수 있습니다.)

A 600 x 420 Rainmeter calendar skin that displays a private Google Calendar iCal feed and Korea's public holidays. It provides previous/next month controls, a Today button, persistent glass-theme settings, ten-minute refreshes aligned to the hour, and an optional double-click shortcut that opens Google Calendar in a selected Chrome profile.

## Requirements

- Windows and [Rainmeter](https://www.rainmeter.net/).
- Google Chrome, if you want the double-click shortcut.
- The Rainmeter **WebView2** plugin, which renders the calendar surface.
- The Rainmeter **RunCommand** plugin, which runs the corner controller and opens the configured Chrome profile.
- The optional [YourPicker](https://github.com/NSTechBytes/YourPicker/releases) plugin for the screen-color eyedropper buttons.

Install both plugins before loading the skin. WebView2 is required for the calendar surface; RunCommand is required for corner invocation and the double-click shortcut.

If YourPicker is missing, clicking the eyedropper inside the color popup shows installation help. Choose **설치 페이지 열기** (Open installation page), install the plugin's `.rmskin` from the official releases, then choose **달력 새로고침** (Refresh calendar). Nothing is downloaded or installed automatically. Choose **RGB 편집으로 돌아가기** (Return to RGB editing) to keep using the palette and RGB/HEX inputs without the plugin. The plugin DLL is intentionally not bundled with this skin.

## Install from a release

1. Download [GoogleCalendar_1.3.3.rmskin](releases/GoogleCalendar_1.3.3.rmskin) using the download button on the repository file page.
2. Double-click the downloaded file, confirm the Rainmeter installer, and select **Install**.
3. Open `Documents\Rainmeter\Skins\GoogleCalendar\@Resources`.
4. Edit `Private.inc` and `ChromeProfile.inc` as described below, then refresh `GoogleCalendar` in Rainmeter.

The installer contains placeholder configuration only. It preserves existing local settings on downgrade; back up the skin first. (다운그레이드 시에도 로컬 설정을 보존합니다. 먼저 스킨을 백업하세요.) It never contains another user's calendar, email address, or Chrome profile.

Version 1.3.3 keeps the read-only calendar and updates the desktop styling. Version 1.3.2 restores the read-only calendar with stronger refresh recovery. It does not load the editor or request Google API write access. Create, edit and delete events in Google Calendar using the double-click shortcut. The previous 1.4.x and 1.5.x installers remain historical editing versions. (1.3.2는 읽기 전용 달력으로 되돌리고 갱신 복구를 보강한 버전입니다. 편집기와 구글 API 쓰기 권한을 사용하지 않습니다. 일정 변경은 더블클릭으로 연 구글 캘린더에서 하세요. 이전 1.4.x와 1.5.x 설치 파일은 편집 기능이 있는 과거 버전입니다.)

v1.1.1 includes the updated today outline, HEX/RGB editing, the screen eyedropper and color-reading fix, plus missing-plugin guidance with an official installation-page link. Screen sampling requires the separately installed YourPicker plugin; it is not bundled. Upgrades preserve the existing calendar/account configuration through `VariableFiles`.

## Install from source


1. Copy this project folder to `Documents\Rainmeter\Skins\GoogleCalendar`.
2. Copy `@Resources\Private.inc.example` to `@Resources\Private.inc`.
3. Copy `@Resources\ChromeProfile.inc.example` to `@Resources\ChromeProfile.inc`.
4. Configure both local files, then refresh `GoogleCalendar` in Rainmeter.

## Button-free hot-corner access

Hold the cursor in the top-left 6 physical pixels of any monitor for 400 ms to bring the calendar above normal application windows. Move into the calendar to interact with it. Leave both the calendar and corner for 600 ms to return it to its original desktop position. No launcher button or invisible input-blocking window is used. The calendar stays loaded and feeds continue updating.

Fullscreen foreground applications and mouse dragging suppress opening. Escape dismisses an open popup; it is observed without intercepting the key, so other applications still receive it. After dismissal, leave the corner before invoking again.

Edit `@Resources/CalendarPeek.ini`, then refresh the skin:

| Setting | Default / options |
|---|---|
| `Enabled` | `1`; use `0` to disable |
| `Corner` | `TopLeft`; also `TopRight`, `BottomLeft`, `BottomRight` |
| `TriggerSize` | `6` physical pixels, range 1–32 |
| `OpenDelayMs` | `400`, range 100–5000 ms |
| `CloseDelayMs` | `600`, range 100–5000 ms |
| `IdleMode` | `Desktop` keeps the desktop calendar; `Hidden` hides it completely when idle |
| `SuppressFullscreen` | `1`; use `0` to allow opening over fullscreen apps |

The controller uses built-in Windows PowerShell 5.1 and .NET; AutoHotkey is not required. RunCommand starts it hidden and terminates it when the skin is refreshed, unloaded, or Rainmeter exits. It does not register global hotkeys or change machine-wide execution policy. Organizational policies may prevent it from starting; in that case disable `Enabled` to keep the existing desktop calendar. Its diagnostic appears in the `MeasureCalendarPeek` measure.

Install the same 1.3.3 `.rmskin` on other devices. Upgrades preserve personal calendar/account configuration and `CalendarPeek.ini`; keep the installer's skin backup option enabled at its default. New devices still require their own calendar setup and WebView2 plugin. `CalendarPeek.state` is a local recovery file for the desktop position and is never distributed.

## Configure your calendar

Open Google Calendar in a browser. For the calendar you want to show, open **Settings and sharing** → **Integrate calendar**, then copy its **Secret address in iCal format**.

Paste that value into the local `@Resources\Private.inc` file:

```ini
[Variables]
CalendarURL=PASTE_YOUR_SECRET_ICAL_URL_HERE
```

Treat this secret iCal URL like a password: anyone holding it can read the events exposed by that feed. Do not paste it into issues, screenshots, commits, or messages. Korea's public-holiday calendar is enabled by default and needs no personal configuration.

## Configure the Chrome shortcut

Open `chrome://version` in the Chrome profile you want to use. Its profile path ends with a directory such as `Default` or `Profile 1`. Use that directory name and the intended Google account in `@Resources\ChromeProfile.inc`:

```ini
[Variables]
ChromePath=C:\Program Files\Google\Chrome\Application\chrome.exe
ChromeProfileDirectory=Default
GoogleAccount=you@example.com
```

Set `ChromePath` only if Chrome is installed elsewhere. Double-click the calendar background to open Google Calendar using these exact settings. There is intentionally **no default-browser fallback**: incorrect settings or a missing RunCommand plugin result in no new browser window rather than opening a different account.

## Use the calendar

- This skin only displays events. Double-click the calendar to manage them in Google Calendar. No OAuth setup or reconnection is needed for the read-only feed. (이 스킨은 일정 조회만 합니다. 일정 변경은 더블클릭으로 연 구글 캘린더에서 하세요. 읽기 전용 피드는 OAuth 설정이나 재연결이 필요하지 않습니다.)

- Hover any date for 80 ms to expand its entire horizontal week row. Other weeks show dates only; moving outside restores the normal layout after 140 ms. The height transition lasts 220 ms without changing the 600 x 420 window. (날짜 위에 마우스를 80밀리초 두면 해당 주의 가로줄 전체가 펼쳐지고 다른 주는 날짜만 표시합니다. 밖으로 이동하면 140밀리초 뒤 복귀하며, 220밀리초 동안 높이가 전환됩니다. 창 크기는 유지됩니다.)
- Expanded days show every event's full title and time in Korea Standard Time, or an all-day label. Scroll inside a date to read additional events. Keyboard users can Tab into the dates and move with arrow keys; reduced-motion preferences disable transitions. (펼친 날짜에서는 모든 일정의 제목과 한국 시간 또는 종일 표시를 볼 수 있습니다. 일정이 많으면 날짜 안에서 스크롤합니다. 탭과 방향키로도 선택할 수 있으며, 움직임 줄이기 설정을 따릅니다.)
- Expansion uses only the height needed by content, capped at 108 pixels. Cursor anchoring preserves the hovered week during transitions; empty weeks normally keep their default height. (내용에 필요한 높이만 늘어나며 최대 108픽셀입니다. 전환 중 커서가 선택한 주에 머물도록 보정하고, 빈 주는 대체로 기본 높이를 유지합니다.)
- Select the left or right arrow to move between months.
- Select **Today** to return to the current month.
- Select the gear icon to set the shared background color, foreground color, and glass opacity. Settings are stored locally in the calendar surface.
- Select a color swatch to open the palette. Use the eyedropper inside this popup to pick a screen color: the R/G/B inputs fill automatically and the selected theme color updates immediately. You can also edit R/G/B (0–255) directly. Press `Esc` during screen picking to cancel without changing the theme.
- The skin refreshes both feeds every 10 minutes, including every hour on the hour. Failed downloads retry after 15 seconds with backoff up to 5 minutes. Validated events stay visible during an outage and are cached locally across skin reloads. Incomplete local downloads are read again before replacing the cache. Internet access is still needed for new updates. (10분마다 갱신하며 실패하면 15초부터 최대 5분 간격으로 다시 시도합니다. 마지막 정상 일정은 로컬에 보관해 새로고침 후에도 표시하고, 불완전한 파일은 다시 읽습니다. 새 일정을 받으려면 인터넷 연결이 필요합니다.)
- Double-click empty calendar space to open Google Calendar in the configured Chrome profile. Buttons and event links keep their normal click behavior.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Empty calendar or a Rainmeter include error | Confirm that `Private.inc` exists, has a `[Variables]` line, and contains a valid secret iCal URL. |
| Calendar surface is not visible | Install or update the Rainmeter WebView2 plugin, then refresh the skin. |
| Double-click does not open Chrome | Install RunCommand, verify `ChromePath`, `ChromeProfileDirectory`, and `GoogleAccount`, then refresh the skin. |
| Events look old | Wait for the next ten-minute refresh or refresh `GoogleCalendar` manually in Rainmeter. |
| Screen color picker does not start | Install the optional YourPicker plugin and refresh Rainmeter; normal color and HEX controls do not need it. |
| A secret URL was committed | Regenerate the iCal secret in Google Calendar, remove it from every commit before publishing, and invalidate any shared copy. |

Rainmeter's log is the best place to find missing-plugin or INI-configuration errors.

## Update and uninstall

Install a newer `.rmskin` over the existing skin. The release manifest preserves `Private.inc` and `ChromeProfile.inc`, so personal values are not overwritten. To remove the skin, unload it in Rainmeter and delete `Documents\Rainmeter\Skins\GoogleCalendar`; delete the two local `.inc` files with it if you no longer need them.

## Develop and test

Install Node.js with Corepack, then install the locked dependencies and run the suite:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm test
```

The test suite verifies calendar behavior, Rainmeter integration, public-file boundaries, and known personal-data patterns. See [RELEASING.md](docs/RELEASING.md) for the package and release checklist.

## Contributing

Keep personal configuration and downloaded `.ics` files local. Start from the example `.inc` files, add or update tests with behavior changes, and run `pnpm test` before opening a pull request.

## License

Project-authored code is available under the [MIT License](LICENSE). The vendored `ical.js` parser has separate MPL-2.0 terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
