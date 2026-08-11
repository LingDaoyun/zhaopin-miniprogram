import { getEntrySession, getStoredAccountUser } from './utils/user-session'

App<IAppOption>({
  globalData: {
    userInfo: getStoredAccountUser(),
    userSession: getEntrySession()
  },

  onError(error) {
    console.error('[app error]', error)
  },

  onUnhandledRejection(event) {
    console.error('[app unhandled rejection]', event)
  }
})
