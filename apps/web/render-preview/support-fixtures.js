// The two route answers the harness cannot get from a server: it is a file:// page.
window.fetch = async (input) => {
  const url = String(input)
  if (url.includes('crash-report')) {
    const text =
      'version: 0.1.0\nplatform: linux x64\nat: openVault (vault/open.ts:112:9)\nat: item=[redacted:id]\nat: blob=[redacted:base64]'
    return {
      ok: true,
      json: async () => ({
        ok: true,
        report: { carriesASnapshot: false, carriesTheWorkspaceId: false },
        capBytes: 262144,
        truncated: { lines: text.split('\n'), droppedFromTheMiddle: 0, sizeBytes: text.length },
        text,
        consent: { sentOnlyAfterReview: true },
      }),
      text: async () => text,
    }
  }
  const bundleText = JSON.stringify(
    {
      appVersion: '0.1.0',
      platform: 'linux x64, node v24.23.0',
      envelopeVersions: { aiTransport: 1, collaborativeTransport: 1 },
      errorCodes: ['locked', 'wrong_key', 'corrupt'],
      titlesIncluded: false,
    },
    null,
    2,
  )
  return {
    ok: true,
    json: async () => ({
      ok: true,
      shape: {
        sections: [
          'appVersion',
          'platform',
          'ceremonyRecord',
          'diagnosticEntries',
          'envelopeVersions',
          'errorCodes',
        ],
        titlesIncluded: false,
        excluded: ['itemTitles', 'itemIds', 'addresses', 'workspaceName'],
      },
      file: {
        files: ['bundle.json', 'summary.txt'],
        savedLocally: true,
        uploadedAutomatically: false,
      },
      unavailable: [{ section: 'ceremonyRecord' }, { section: 'diagnosticEntries' }],
      text: bundleText,
      summary: 'sections: appVersion',
      sizeBytes: bundleText.length,
    }),
    text: async () => bundleText,
  }
}
