package analysis

// ScheduleClose leaves the WebMessageReceived callback before disposing native
// controllers. Controller.Close can pump messages; callers must wait for done
// rather than treating dispatch acceptance as a completed close.
func ScheduleClose(id string, dispatch func(func()), closeTab func(string) error, done func(error), lookup ...func(string) (Site, error)) error {
	find := Find
	if len(lookup) > 0 {
		find = lookup[0]
	}
	if _, err := find(id); err != nil {
		return err
	}
	dispatch(func() { done(closeTab(id)) })
	return nil
}
